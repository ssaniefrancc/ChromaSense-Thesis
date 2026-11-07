"""Project migrated records into the existing Analytics response format."""

from types import SimpleNamespace

from sqlalchemy import text

from analytics_data import pack_participant, pack_record


WEB_RECORDS = text("""
    SELECT coalesce(s.legacy_web_id, s.web_id) AS id, s.declared_name AS user_name, s.created_at,
           a.predicted_season AS detected_season,
           CASE WHEN a.legacy_snapshot THEN a.legacy_palette
                ELSE json_build_object('detected', a.detected_colors, 'seasonal', a.seasonal_palette)
           END AS color_palette,
           a.recommendations AS ai_recommendations, i.answers AS initial_survey_data,
           f.rating AS final_rating, f.comments AS final_comments, f.rating_is_demo
    FROM chromasense_v2.analysis_sessions s
    LEFT JOIN LATERAL (
        SELECT * FROM chromasense_v2.color_analyses
        WHERE session_id = s.id
        ORDER BY analyzed_at DESC NULLS LAST, id DESC LIMIT 1
    ) a ON true
    LEFT JOIN chromasense_v2.survey_responses i ON i.session_id = s.id AND i.kind = 'initial'
    LEFT JOIN chromasense_v2.survey_responses f ON f.session_id = s.id AND f.kind = 'final'
    WHERE s.source = 'web' AND coalesce(s.legacy_web_id, s.web_id) IS NOT NULL
      AND (CAST(:id AS bigint) IS NULL OR coalesce(s.legacy_web_id, s.web_id) = :id)
""")

REFERENCE_RECORDS = text("""
    SELECT coalesce(r.legacy_reference_id, 2147483648 + r.id) AS id,
           r.created_at, r.confirmed_season, r.label_status,
           a.predicted_season, a.detected_colors, a.seasonal_palette, a.chromatic_profile,
           v.rating, u.participant_code, u.display_name,
           CASE WHEN u.participant_code IS NOT NULL
                THEN coalesce(s.legacy_participant_id, 2147483648 + s.id)
           END AS participant_id
    FROM chromasense_v2.image_references r
    LEFT JOIN chromasense_v2.analysis_sessions s ON s.reference_id = r.id
    LEFT JOIN chromasense_v2.color_analyses a ON a.session_id = s.id
    LEFT JOIN chromasense_v2.users u ON u.id = s.user_id
    LEFT JOIN chromasense_v2.reference_simulated_ratings v ON v.reference_id = r.id
    WHERE CAST(:id AS bigint) IS NULL
       OR (:kind = 'P' AND u.participant_code IS NOT NULL
           AND coalesce(s.legacy_participant_id, 2147483648 + s.id) = :id)
       OR (:kind = 'R' AND u.participant_code IS NULL
           AND coalesce(r.legacy_reference_id, 2147483648 + r.id) = :id)
""")


def load_normalized_records(connection, *, detail=False, record_id=None):
    kind, row_id = record_id or (None, None)
    records = []
    if kind in (None, "S"):
        records.extend(
            pack_record(row, detail=detail)
            for row in connection.execute(WEB_RECORDS, {"id": row_id})
        )
    references = (
        connection.execute(REFERENCE_RECORDS, {"id": row_id, "kind": kind})
        if kind != "S" else ()
    )
    for row in references:
        if row.participant_id is None:
            record = pack_record(row, reference=True, detail=detail, simulated_rating=row.rating)
        else:
            # The public participant ID comes from the link, not the reference.
            link = SimpleNamespace(id=row.participant_id, participant_code=row.participant_code,
                                   display_name=row.display_name)
            record = pack_participant(link, row, simulated_rating=row.rating, detail=detail)
        records.append(record)
    return sorted(records, key=lambda r: (r["createdAt"] or "", r["id"]), reverse=True)
