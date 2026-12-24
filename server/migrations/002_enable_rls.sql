-- YOL migration 002: keep application tables inaccessible through the Supabase Data API.
-- The YOL Node API uses its private PostgreSQL connection; it does not use anon/authenticated keys.
BEGIN;

ALTER TABLE clinicians ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE clinicians, auth_sessions, patients, patient_assignments,
  assessment_sessions, audit_log FROM anon, authenticated;

COMMIT;
