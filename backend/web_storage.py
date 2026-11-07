"""Web writes for the normalized PostgreSQL schema."""

import hashlib
import json
import uuid
from pathlib import Path

from sqlalchemy import text
from werkzeug.utils import secure_filename

from database import db


def query(sql, **values):
    return db.session.execute(text(sql), values)


def mark_active(connection=None):
    connection = db.session if connection is None else connection
    connection.execute(text("SELECT pg_advisory_xact_lock_shared(21706, 1)"))
    connection.execute(text(
        "INSERT INTO chromasense_v2.web_storage_active VALUES (true) ON CONFLICT DO NOTHING"
    ))


def create_session(name, survey):
    mark_active()
    row = query("""
        INSERT INTO chromasense_v2.analysis_sessions (source, web_id, declared_name, created_at)
        VALUES ('web', nextval('chromasense_v2.web_session_id'), :name, timezone('UTC', now()))
        RETURNING id, web_id
    """, name=name).one()
    if survey is not None:
        query("""
            INSERT INTO chromasense_v2.survey_responses (session_id, kind, answers, submitted_at)
            VALUES (:id, 'initial', CAST(:answers AS json), timezone('UTC', now()))
        """, id=row.id, answers=json.dumps(survey))
    db.session.commit()
    return row.web_id


def find_session(public_id):
    return query("""
        SELECT s.id, i.answers FROM chromasense_v2.analysis_sessions s
        LEFT JOIN chromasense_v2.survey_responses i ON i.session_id = s.id AND i.kind = 'initial'
        WHERE s.source = 'web' AND (s.legacy_web_id = :id OR s.web_id = :id)
    """, id=public_id).one_or_none()


def save_feedback(session_id, rating, comments):
    mark_active()
    query("""
        INSERT INTO chromasense_v2.survey_responses
            (session_id, kind, rating, comments, submitted_at)
        VALUES (:id, 'final', :rating, :comments, timezone('UTC', now()))
        ON CONFLICT (session_id, kind) DO UPDATE SET
            rating = EXCLUDED.rating, comments = EXCLUDED.comments, rating_is_demo = false,
            submitted_at = EXCLUDED.submitted_at
    """, id=session_id, rating=rating, comments=comments)
    db.session.commit()


def save_analysis(session_id, file, prediction, advice, uploads):
    mark_active()
    # Serialize writes to a session so its latest analysis has a deterministic order.
    query("SELECT id FROM chromasense_v2.analysis_sessions WHERE id = :id FOR UPDATE",
          id=session_id).scalar_one()
    file.seek(0)
    digest = hashlib.file_digest(file.stream, "sha256").hexdigest()
    file.seek(0)
    filename = secure_filename(file.filename)[:180] or "foto"
    stored_name = f"{uuid.uuid4().hex}_{filename}"
    image_id = query("""
        INSERT INTO chromasense_v2.images (filepath, filename, sha256)
        VALUES (:path, :filename, :digest)
        ON CONFLICT (sha256) DO NOTHING RETURNING id
    """, path=f"uploads/{stored_name}", filename=filename, digest=digest).scalar_one_or_none()
    pending_file = None
    try:
        if image_id is None:
            image_id = query("SELECT id FROM chromasense_v2.images WHERE sha256 = :digest",
                             digest=digest).scalar_one()
        else:
            pending_file = Path(uploads) / stored_name
            file.save(pending_file)
        query("""
            INSERT INTO chromasense_v2.color_analyses
                (session_id, image_id, predicted_season, detected_colors, chromatic_profile,
                 seasonal_palette, recommendations, analyzed_at)
            VALUES (:session, :image, :season, CAST(:colors AS json), CAST(:profile AS json),
                    CAST(:palette AS json), :advice, timezone('UTC', clock_timestamp()))
            ON CONFLICT (session_id, image_id) WHERE NOT legacy_snapshot DO UPDATE SET
                predicted_season = EXCLUDED.predicted_season, detected_colors = EXCLUDED.detected_colors,
                chromatic_profile = EXCLUDED.chromatic_profile, seasonal_palette = EXCLUDED.seasonal_palette,
                recommendations = EXCLUDED.recommendations, analyzed_at = EXCLUDED.analyzed_at
        """, session=session_id, image=image_id, season=prediction.get("season"),
              colors=json.dumps(prediction.get("detected_colors")),
              profile=json.dumps(prediction.get("chromatic_profile")),
              palette=json.dumps(prediction.get("palette")), advice=advice)
    except Exception:
        db.session.rollback()
        if pending_file is not None:
            pending_file.unlink(missing_ok=True)
        raise
    # If the connection drops during commit, retain the file for recovery.
    db.session.commit()


def reanalysis_targets():
    return list(query("""
        SELECT s.id, s.declared_name AS user_name, i.filepath AS photo_filepath,
               a.id AS analysis_id, a.analyzed_at, a.predicted_season AS detected_season,
               survey.answers AS initial_survey_data
        FROM chromasense_v2.analysis_sessions s
        JOIN LATERAL (
            SELECT * FROM chromasense_v2.color_analyses
            WHERE session_id = s.id
            ORDER BY analyzed_at DESC NULLS LAST, id DESC LIMIT 1
        ) a ON true
        JOIN chromasense_v2.images i ON i.id = a.image_id
        LEFT JOIN chromasense_v2.survey_responses survey
            ON survey.session_id = s.id AND survey.kind = 'initial'
        WHERE s.source = 'web'
    """))


def update_analysis(target, prediction, advice):
    mark_active()
    query("SELECT id FROM chromasense_v2.analysis_sessions WHERE id = :id FOR UPDATE",
          id=target.id).scalar_one()
    colors = prediction.get("detected_colors")
    palette = prediction.get("palette")
    changed = query("""
        UPDATE chromasense_v2.color_analyses
        SET predicted_season = :season, recommendations = :advice,
            detected_colors = CAST(:colors AS json), seasonal_palette = CAST(:palette AS json),
            chromatic_profile = CAST(:profile AS json),
            legacy_palette = CASE WHEN legacy_snapshot THEN CAST(:legacy AS json) END,
            analyzed_at = timezone('UTC', clock_timestamp())
        WHERE id = :analysis AND analyzed_at IS NOT DISTINCT FROM :previous
          AND id = (
              SELECT id FROM chromasense_v2.color_analyses WHERE session_id = :session
              ORDER BY analyzed_at DESC NULLS LAST, id DESC LIMIT 1
          )
    """, season=prediction.get("season"), advice=advice, colors=json.dumps(colors),
          palette=json.dumps(palette), profile=json.dumps(prediction.get("chromatic_profile")),
          legacy=json.dumps({"seasonal": palette, "detected": colors}),
          analysis=target.analysis_id, previous=target.analyzed_at, session=target.id).rowcount
    if changed:
        db.session.commit()
    else:
        db.session.rollback()
    return bool(changed)
