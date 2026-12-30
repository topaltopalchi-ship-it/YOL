-- YOL migration 002: keep application tables inaccessible through the Supabase Data API.
-- The YOL API uses a private PostgreSQL connection and does not use anon/authenticated keys.
BEGIN;

ALTER TABLE clinicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Supabase provides these roles. Local PostgreSQL/CI may not, so revoke conditionally.
DO $yol$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE clinicians, auth_sessions, patients, patient_assignments,
      assessment_sessions, audit_log FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE clinicians, auth_sessions, patients, patient_assignments,
      assessment_sessions, audit_log FROM authenticated;
  END IF;
END
$yol$;

COMMIT;
