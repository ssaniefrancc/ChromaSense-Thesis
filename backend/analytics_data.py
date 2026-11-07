"""Read-only data adapter. Survey and simulated ratings retain explicit provenance."""

import json
import re
from datetime import date
from sqlalchemy import select
from database import db
from models import (
    AnalysisSession,
    ReferenceImageSample,
    ReferenceSimulatedRating,
    ParticipantSession,
)

HEX = re.compile(r"^#[0-9a-fA-F]{6}$")


def parse_palette(raw):
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except (ValueError, TypeError):
            raw = None
    if isinstance(raw, list):
        raw = {"seasonal": raw}
    raw = raw if isinstance(raw, dict) else {}
    detected = raw.get("detected") or {}
    seasonal = raw.get("seasonal") or []
    return {
        "detected": (
            {
                key: value
                for key, value in detected.items()
                if key in ("skin", "hair", "eyes")
                and isinstance(value, str)
                and HEX.fullmatch(value)
            }
            if isinstance(detected, dict)
            else {}
        ),
        "seasonal": (
            [value for value in seasonal if isinstance(value, str) and HEX.fullmatch(value)]
            if isinstance(seasonal, list)
            else []
        ),
    }


def pack_record(row, reference=False, detail=False, simulated_rating=None):
    palette = (
        {"detected": row.detected_colors, "seasonal": row.seasonal_palette}
        if reference
        else row.color_palette
    )
    record = dict(
        id=f"{'R' if reference else 'S'}-{row.id}",
        kind="reference" if reference else "session",
        name=f"Muestra de referencia {row.id}" if reference else (row.user_name or "Sin nombre"),
        season=(row.confirmed_season or row.predicted_season) if reference else row.detected_season,
        rating=simulated_rating if reference else row.final_rating,
        ratingSource=(
            ("simulated" if simulated_rating is not None else None)
            if reference
            else (
                ("simulated" if row.rating_is_demo else "survey")
                if row.final_rating is not None else None
            )
        ),
        createdAt=row.created_at.isoformat() if row.created_at else None,
        colors=parse_palette(palette),
        labelStatus=row.label_status if reference else None,
        participantId=None,
        origin="reference" if reference else "survey_session",
    )
    if detail:
        record.update(
            advice=None if reference else row.ai_recommendations,
            comments=None if reference else row.final_comments,
            survey=None if reference else row.initial_survey_data,
            profile=row.chromatic_profile if reference else None,
        )
    return record


def pack_participant(link, sample, simulated_rating=None, detail=False):
    record = pack_record(sample, reference=True, detail=detail, simulated_rating=simulated_rating)
    record.update(
        id=f"P-{link.id}",
        kind="session",
        name=link.display_name or f"Participante {link.participant_code}",
        participantId=link.participant_code,
        origin="reference_import",
    )
    return record


def load_records(*, detail=False, session=None):
    session = db.session if session is None else session
    records = [pack_record(row, detail=detail) for row in session.scalars(select(AnalysisSession))]
    simulated = {
        row.reference_id: row.rating for row in session.scalars(select(ReferenceSimulatedRating))
    }
    participants = {
        row.reference_id: row for row in session.scalars(select(ParticipantSession))
    }
    for row in session.scalars(select(ReferenceImageSample)):
        linked = participants.get(row.id)
        records.append(
            pack_participant(linked, row, simulated.get(row.id), detail=detail)
            if linked
            else pack_record(row, reference=True, detail=detail, simulated_rating=simulated.get(row.id))
        )
    return sorted(records, key=lambda r: (r["createdAt"] or "", r["id"]), reverse=True)


def load_record(record_id):
    if not re.fullmatch(r"[SRP]-[1-9][0-9]*", record_id):
        return None
    row_id = int(record_id[2:])
    if record_id.startswith("P-"):
        link = db.session.get(ParticipantSession, row_id)
        if not link:
            return None
        sample = db.session.get(ReferenceImageSample, link.reference_id)
        rating = db.session.get(ReferenceSimulatedRating, link.reference_id)
        return (
            pack_participant(link, sample, rating.rating if rating else None, detail=True)
            if sample
            else None
        )
    reference = record_id.startswith("R-")
    if reference and ParticipantSession.query.filter_by(reference_id=row_id).first():
        return None
    row = db.session.get(ReferenceImageSample if reference else AnalysisSession, row_id)
    rating = db.session.get(ReferenceSimulatedRating, row_id) if reference and row else None
    return (
        pack_record(
            row,
            reference=reference,
            detail=True,
            simulated_rating=rating.rating if rating else None,
        )
        if row
        else None
    )


def filter_records(records, args):
    start, end = args.get("start", ""), args.get("end", "")
    for value in (start, end):
        if value:
            date.fromisoformat(value)
    if start and end and start > end:
        raise ValueError("Rango de fechas inválido.")
    minimum = int(args.get("min_rating", "0"))
    if not 0 <= minimum <= 5:
        raise ValueError("Calificación inválida.")
    kind = args.get("kind", "all")
    if kind not in ("all", "session", "reference"):
        raise ValueError("Tipo inválido.")
    seasons = args.getlist("season")
    search = args.get("q", "").strip().casefold()
    return [
        r
        for r in records
        if (not start or (r["createdAt"] or "")[:10] >= start)
        and (not end or (r["createdAt"] is not None and r["createdAt"][:10] <= end))
        and (kind == "all" or r["kind"] == kind)
        and (not seasons or (r["season"] or "Sin estación") in seasons)
        and (r["rating"] or 0) >= minimum
        and (not search or search in f"{r['name']} {r['id']} {r['season'] or ''}".casefold())
    ]
