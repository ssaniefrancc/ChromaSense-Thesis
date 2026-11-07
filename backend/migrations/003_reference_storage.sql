ALTER TABLE chromasense_v2.analysis_sessions
    ADD COLUMN IF NOT EXISTS reference_id bigint UNIQUE REFERENCES chromasense_v2.image_references;

UPDATE chromasense_v2.analysis_sessions s
SET reference_id = r.id
FROM chromasense_v2.image_references r
WHERE s.legacy_reference_id = r.legacy_reference_id
  AND s.reference_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_v2_reference_participant
    ON chromasense_v2.analysis_sessions (user_id)
    WHERE source = 'reference' AND user_id IS NOT NULL;
