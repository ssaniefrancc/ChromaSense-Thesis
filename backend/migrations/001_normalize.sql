-- Execute inside a transaction. Legacy tables remain the source of truth until cutover.
SELECT pg_advisory_xact_lock(21706, 1);
LOCK TABLE public.analysis_sessions, public.reference_image_samples,
    public.participant_sessions, public.reference_simulated_ratings IN SHARE MODE;

CREATE SCHEMA IF NOT EXISTS chromasense_v2;

CREATE TABLE IF NOT EXISTS chromasense_v2.users (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    participant_code varchar(32) UNIQUE,
    display_name varchar(100)
);

CREATE TABLE IF NOT EXISTS chromasense_v2.images (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    filepath varchar(255) NOT NULL,
    filename varchar(255),
    sha256 varchar(64) UNIQUE,
    legacy_web_id integer UNIQUE,
    legacy_reference_id integer UNIQUE,
    CHECK (num_nonnulls(legacy_web_id, legacy_reference_id) <= 1)
);

CREATE TABLE IF NOT EXISTS chromasense_v2.image_references (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    image_id bigint NOT NULL UNIQUE REFERENCES chromasense_v2.images,
    legacy_reference_id integer UNIQUE,
    confirmed_season varchar(50),
    label_status varchar(40) NOT NULL,
    created_at timestamp NOT NULL
);

CREATE TABLE IF NOT EXISTS chromasense_v2.analysis_sessions (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id bigint REFERENCES chromasense_v2.users,
    source text NOT NULL CHECK (source IN ('web', 'reference')),
    declared_name varchar(100),
    created_at timestamp,
    legacy_web_id integer UNIQUE,
    legacy_reference_id integer UNIQUE,
    legacy_participant_id integer UNIQUE,
    participant_registered_at timestamp,
    CHECK (
        (source = 'web' AND legacy_reference_id IS NULL AND legacy_participant_id IS NULL)
        OR (source = 'reference' AND legacy_web_id IS NULL)
    )
);

CREATE TABLE IF NOT EXISTS chromasense_v2.color_analyses (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id bigint NOT NULL REFERENCES chromasense_v2.analysis_sessions,
    image_id bigint REFERENCES chromasense_v2.images,
    predicted_season varchar(50),
    detected_colors json,
    chromatic_profile json,
    seasonal_palette json,
    recommendations text,
    legacy_palette json,
    legacy_snapshot boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS ix_v2_analyses_session ON chromasense_v2.color_analyses (session_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_v2_legacy_analysis
    ON chromasense_v2.color_analyses (session_id) WHERE legacy_snapshot;

CREATE TABLE IF NOT EXISTS chromasense_v2.survey_responses (
    session_id bigint NOT NULL REFERENCES chromasense_v2.analysis_sessions,
    kind text NOT NULL CHECK (kind IN ('initial', 'final')),
    answers json,
    rating integer CHECK (rating BETWEEN 1 AND 5),
    rating_is_demo boolean NOT NULL DEFAULT false,
    comments text,
    submitted_at timestamp,
    PRIMARY KEY (session_id, kind),
    CHECK (
        (kind = 'initial' AND answers IS NOT NULL AND rating IS NULL AND comments IS NULL)
        OR (kind = 'final' AND answers IS NULL AND (rating IS NOT NULL OR comments IS NOT NULL))
    )
);
ALTER TABLE chromasense_v2.survey_responses
    ADD COLUMN IF NOT EXISTS rating_is_demo boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS chromasense_v2.reference_simulated_ratings (
    reference_id bigint PRIMARY KEY REFERENCES chromasense_v2.image_references,
    rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
    created_at timestamp NOT NULL
);

-- A declared web name is kept on its session. Only confirmed participant codes identify users.
INSERT INTO chromasense_v2.users (participant_code, display_name)
SELECT participant_code, to_jsonb(p) ->> 'display_name' FROM public.participant_sessions p
ON CONFLICT (participant_code) DO UPDATE SET display_name = EXCLUDED.display_name;

-- Reference files already have a verified identifier in the legacy schema.
-- Web uploads have no stored hash. Keep their identity per session until files can be verified.
INSERT INTO chromasense_v2.images (filepath, legacy_web_id)
SELECT photo_filepath, id FROM public.analysis_sessions WHERE photo_filepath IS NOT NULL
ON CONFLICT (legacy_web_id) DO UPDATE SET filepath = EXCLUDED.filepath;

INSERT INTO chromasense_v2.images (filepath, filename, sha256, legacy_reference_id)
SELECT photo_filepath, image_filename, image_sha256, id FROM public.reference_image_samples
ON CONFLICT (legacy_reference_id) DO UPDATE SET
    filepath = EXCLUDED.filepath, filename = EXCLUDED.filename, sha256 = EXCLUDED.sha256;

INSERT INTO chromasense_v2.image_references (
    image_id, legacy_reference_id, confirmed_season, label_status, created_at
)
SELECT i.id, r.id, r.confirmed_season, r.label_status, r.created_at
FROM public.reference_image_samples r
JOIN chromasense_v2.images i ON i.legacy_reference_id = r.id
ON CONFLICT (legacy_reference_id) DO UPDATE SET
    confirmed_season = EXCLUDED.confirmed_season, label_status = EXCLUDED.label_status,
    created_at = EXCLUDED.created_at;

INSERT INTO chromasense_v2.analysis_sessions (source, declared_name, created_at, legacy_web_id)
SELECT 'web', user_name, created_at, id FROM public.analysis_sessions
ON CONFLICT (legacy_web_id) DO UPDATE SET
    declared_name = EXCLUDED.declared_name, created_at = EXCLUDED.created_at;

INSERT INTO chromasense_v2.analysis_sessions (
    source, user_id, created_at, legacy_reference_id, legacy_participant_id,
    participant_registered_at
)
SELECT 'reference', u.id, r.created_at, r.id, p.id, p.registered_at
FROM public.reference_image_samples r
LEFT JOIN public.participant_sessions p ON p.reference_id = r.id
LEFT JOIN chromasense_v2.users u ON u.participant_code = p.participant_code
ON CONFLICT (legacy_reference_id) DO UPDATE SET
    user_id = EXCLUDED.user_id, created_at = EXCLUDED.created_at,
    legacy_participant_id = EXCLUDED.legacy_participant_id,
    participant_registered_at = EXCLUDED.participant_registered_at;

INSERT INTO chromasense_v2.color_analyses (
    session_id, image_id, predicted_season, detected_colors, chromatic_profile,
    seasonal_palette, recommendations, legacy_palette, legacy_snapshot
)
SELECT s.id, i.id, w.detected_season, w.color_palette -> 'detected', NULL,
    w.color_palette -> 'seasonal', w.ai_recommendations, w.color_palette, true
FROM public.analysis_sessions w
JOIN chromasense_v2.analysis_sessions s ON s.legacy_web_id = w.id
LEFT JOIN chromasense_v2.images i ON i.legacy_web_id = w.id AND w.photo_filepath IS NOT NULL
WHERE num_nonnulls(w.photo_filepath, w.detected_season, w.color_palette, w.ai_recommendations) > 0
UNION ALL
SELECT s.id, i.id, r.predicted_season, r.detected_colors, r.chromatic_profile,
    r.seasonal_palette, NULL, NULL, true
FROM public.reference_image_samples r
JOIN chromasense_v2.analysis_sessions s ON s.legacy_reference_id = r.id
JOIN chromasense_v2.images i ON i.legacy_reference_id = r.id
ON CONFLICT (session_id) WHERE legacy_snapshot DO UPDATE SET
    image_id = EXCLUDED.image_id, predicted_season = EXCLUDED.predicted_season,
    detected_colors = EXCLUDED.detected_colors, chromatic_profile = EXCLUDED.chromatic_profile,
    seasonal_palette = EXCLUDED.seasonal_palette, recommendations = EXCLUDED.recommendations,
    legacy_palette = EXCLUDED.legacy_palette;

INSERT INTO chromasense_v2.survey_responses (session_id, kind, answers, rating, comments, rating_is_demo)
SELECT s.id, 'initial', w.initial_survey_data, NULL, NULL, false
FROM public.analysis_sessions w
JOIN chromasense_v2.analysis_sessions s ON s.legacy_web_id = w.id
WHERE w.initial_survey_data IS NOT NULL AND json_typeof(w.initial_survey_data) <> 'null'
UNION ALL
SELECT s.id, 'final', NULL, w.final_rating, w.final_comments,
    coalesce((to_jsonb(w) ->> 'rating_is_demo')::boolean, false)
FROM public.analysis_sessions w
JOIN chromasense_v2.analysis_sessions s ON s.legacy_web_id = w.id
WHERE num_nonnulls(w.final_rating, w.final_comments) > 0
ON CONFLICT (session_id, kind) DO UPDATE SET
    answers = EXCLUDED.answers, rating = EXCLUDED.rating, comments = EXCLUDED.comments,
    rating_is_demo = EXCLUDED.rating_is_demo;

INSERT INTO chromasense_v2.reference_simulated_ratings (reference_id, rating, created_at)
SELECT r.id, v.rating, v.created_at
FROM public.reference_simulated_ratings v
JOIN chromasense_v2.image_references r ON r.legacy_reference_id = v.reference_id
ON CONFLICT (reference_id) DO UPDATE SET rating = EXCLUDED.rating, created_at = EXCLUDED.created_at;

-- Abort rather than silently accepting stale data or an incomplete copy.
DO $$
BEGIN
    IF (SELECT count(*) FROM chromasense_v2.analysis_sessions WHERE legacy_web_id IS NOT NULL)
        <> (SELECT count(*) FROM public.analysis_sessions)
    OR (SELECT count(*) FROM chromasense_v2.image_references WHERE legacy_reference_id IS NOT NULL)
        <> (SELECT count(*) FROM public.reference_image_samples)
    OR (SELECT count(*) FROM chromasense_v2.analysis_sessions WHERE legacy_participant_id IS NOT NULL)
        <> (SELECT count(*) FROM public.participant_sessions)
    OR (SELECT count(*) FROM chromasense_v2.images WHERE legacy_web_id IS NOT NULL)
        <> (SELECT count(*) FROM public.analysis_sessions WHERE photo_filepath IS NOT NULL)
    OR (SELECT count(*) FROM chromasense_v2.color_analyses WHERE legacy_snapshot)
        <> (SELECT count(*) FROM public.reference_image_samples) +
           (SELECT count(*) FROM public.analysis_sessions
            WHERE num_nonnulls(photo_filepath, detected_season, color_palette, ai_recommendations) > 0)
    OR (SELECT count(*) FROM chromasense_v2.survey_responses)
        <> (SELECT count(*) FROM public.analysis_sessions
            WHERE initial_survey_data IS NOT NULL AND json_typeof(initial_survey_data) <> 'null') +
           (SELECT count(*) FROM public.analysis_sessions
            WHERE num_nonnulls(final_rating, final_comments) > 0)
    OR (SELECT count(*) FROM chromasense_v2.reference_simulated_ratings)
        <> (SELECT count(*) FROM public.reference_simulated_ratings)
    THEN
        RAISE EXCEPTION 'La copia no coincide con el origen. Se cancela la migración.';
    END IF;
END $$;
