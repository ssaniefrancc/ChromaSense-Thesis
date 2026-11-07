"""Persistence for reference utilities using the normalized schema."""

import json
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import text

from web_storage import mark_active


def utility_settings():
    load_dotenv(Path(__file__).with_name(".env"))
    return os.environ.get("DATABASE_URL"), os.getenv("NORMALIZED_WEB_STORAGE") == "1"


def lock_reference_writes(connection):
    mark_active(connection)
    connection.execute(text("SELECT pg_advisory_xact_lock(21706, 2)"))


REFERENCES = text("""
    SELECT r.id, coalesce(r.legacy_reference_id, 2147483648 + r.id) AS public_id, i.sha256
    FROM chromasense_v2.image_references r
    JOIN chromasense_v2.images i ON i.id = r.image_id
    ORDER BY public_id
""")


def insert_references(connection, samples, target):
    lock_reference_writes(connection)
    existing = list(connection.execute(REFERENCES))
    remaining = max(0, target - len(existing))
    hashes = {row.sha256 for row in existing}
    eligible = [sample for sample in samples if sample.image_sha256 not in hashes]
    if len(eligible) < remaining:
        raise RuntimeError("Las referencias cambiaron durante el análisis. Repite la importación.")
    for sample in eligible[:remaining]:
        image_id = connection.execute(text("""
            INSERT INTO chromasense_v2.images (filepath, filename, sha256)
            VALUES (:path, :filename, :digest)
            ON CONFLICT (sha256) DO NOTHING RETURNING id
        """), dict(path=sample.photo_filepath, filename=sample.image_filename,
                   digest=sample.image_sha256)).scalar_one_or_none()
        if image_id is None:
            image_id = connection.execute(text(
                "SELECT id FROM chromasense_v2.images WHERE sha256 = :digest"
            ), {"digest": sample.image_sha256}).scalar_one()
        reference_id = connection.execute(text("""
            INSERT INTO chromasense_v2.image_references (image_id, label_status, created_at)
            VALUES (:image, :status, :created) RETURNING id
        """), dict(image=image_id, status=sample.label_status,
                   created=sample.created_at)).scalar_one()
        session_id = connection.execute(text("""
            INSERT INTO chromasense_v2.analysis_sessions (source, reference_id, created_at)
            VALUES ('reference', :reference, :created) RETURNING id
        """), dict(reference=reference_id, created=sample.created_at)).scalar_one()
        connection.execute(text("""
            INSERT INTO chromasense_v2.color_analyses
                (session_id, image_id, predicted_season, detected_colors, chromatic_profile,
                 seasonal_palette, analyzed_at)
            VALUES (:session, :image, :season, CAST(:colors AS json), CAST(:profile AS json),
                    CAST(:palette AS json), :created)
        """), dict(session=session_id, image=image_id, season=sample.predicted_season,
                   colors=json.dumps(sample.detected_colors), profile=json.dumps(sample.chromatic_profile),
                   palette=json.dumps(sample.seasonal_palette), created=sample.created_at))
    return remaining


def register_participants(connection, plan, references):
    lock_reference_writes(connection)
    if list(connection.execute(REFERENCES)) != references:
        raise RuntimeError("Las referencias cambiaron. Repite el registro.")
    by_public_id = {row.public_id: row.id for row in references}
    updated = 0
    for item in plan:
        reference_id = by_public_id[item["reference_id"]]
        code = item["participant_code"]
        current = connection.execute(text("""
            SELECT u.participant_code
            FROM chromasense_v2.analysis_sessions s
            LEFT JOIN chromasense_v2.users u ON u.id = s.user_id
            WHERE s.reference_id = :reference
        """), {"reference": reference_id}).scalar_one()
        if current == code:
            continue
        if current is not None:
            raise ValueError(f"La referencia {item['reference_id']} ya tiene otro participante.")
        user_id = connection.execute(text("""
            INSERT INTO chromasense_v2.users (participant_code) VALUES (:code)
            ON CONFLICT (participant_code) DO NOTHING RETURNING id
        """), {"code": code}).scalar_one_or_none()
        if user_id is None:
            user_id = connection.execute(text(
                "SELECT id FROM chromasense_v2.users WHERE participant_code = :code"
            ), {"code": code}).scalar_one()
        # The partial unique index rejects assigning an existing code to a second reference.
        connection.execute(text("""
            UPDATE chromasense_v2.analysis_sessions SET user_id = :user,
                participant_registered_at = timezone('UTC', now())
            WHERE reference_id = :reference
        """), dict(user=user_id, reference=reference_id))
        updated += 1
    return updated
