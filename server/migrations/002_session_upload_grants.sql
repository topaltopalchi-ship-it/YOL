-- YOL PostgreSQL migration 002: clinician-bound, one-time session upload grants.
-- Additive only. This migration is not automatically applied by the Worker.

BEGIN;

CREATE TABLE IF NOT EXISTS session_upload_grants (
  id uuid PRIMARY KEY,
  token_hash char(64) NOT NULL UNIQUE,
  patient_code varchar(64) NOT NULL
    REFERENCES patients(code) ON UPDATE CASCADE ON DELETE CASCADE,
  session_id varchar(128) NOT NULL CHECK (length(btrim(session_id)) BETWEEN 1 AND 128),
  issued_to_username varchar(40) NOT NULL
    REFERENCES clinicians(username) ON UPDATE CASCADE ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  revoked_at timestamptz,
  consent_expected boolean NOT NULL DEFAULT false,
  report_digest char(64),
  CHECK (expires_at > created_at),
  CHECK (consumed_at IS NULL OR revoked_at IS NULL),
  CHECK (report_digest IS NULL OR consumed_at IS NOT NULL),
  CHECK (report_digest IS NULL OR report_digest ~ '^[0-9a-f]{64}$')
);

-- Permit a new grant for a session after an earlier grant expires or is revoked,
-- while preventing two simultaneously usable grants for the same session.
CREATE UNIQUE INDEX IF NOT EXISTS session_upload_grants_active_session_idx
  ON session_upload_grants(session_id)
  WHERE consumed_at IS NULL AND revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS session_upload_grants_expiry_idx
  ON session_upload_grants(expires_at)
  WHERE consumed_at IS NULL AND revoked_at IS NULL;

CREATE INDEX IF NOT EXISTS session_upload_grants_patient_created_idx
  ON session_upload_grants(patient_code, created_at DESC);

CREATE INDEX IF NOT EXISTS session_upload_grants_issuer_created_idx
  ON session_upload_grants(issued_to_username, created_at DESC);

COMMIT;
