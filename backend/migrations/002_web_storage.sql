CREATE SEQUENCE IF NOT EXISTS chromasense_v2.web_session_id START WITH 2147483648;

ALTER TABLE chromasense_v2.analysis_sessions
    ADD COLUMN IF NOT EXISTS web_id bigint UNIQUE CHECK (web_id >= 2147483648);

ALTER TABLE chromasense_v2.color_analyses
    ADD COLUMN IF NOT EXISTS analyzed_at timestamp;

CREATE UNIQUE INDEX IF NOT EXISTS uq_v2_web_analysis_image
    ON chromasense_v2.color_analyses (session_id, image_id) WHERE NOT legacy_snapshot;

CREATE TABLE IF NOT EXISTS chromasense_v2.web_storage_active (
    singleton boolean PRIMARY KEY CHECK (singleton)
);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM chromasense_v2.web_storage_active) THEN
        RAISE EXCEPTION 'El esquema normalizado ya recibió escrituras web. Usa una copia nueva para repetir la migración.';
    END IF;
END $$;
