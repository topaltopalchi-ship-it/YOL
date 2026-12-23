-- YOL PostgreSQL schema, migration 001.
-- This migration is intentionally not auto-applied by the application.
-- Back up existing JSON files and run only after the PostgreSQL adapter is deployed
-- and a verified import/export procedure is available.

BEGIN;

CREATE TABLE IF NOT EXISTS clinicians (
  id uuid PRIMARY KEY,
  username varchar(40) NOT NULL UNIQUE,
  role varchar(16) NOT NULL CHECK (role IN ('admin', 'clinician')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL,
  created_by varchar(40) NOT NULL,
  password_salt text NOT NULL,
  password_hash text NOT NULL,
  deactivated_at timestamptz,
  deactivated_by varchar(40),
  CHECK ((active AND deactivated_at IS NULL) OR NOT active)
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash char(64) PRIMARY KEY,
  username varchar(40) NOT NULL REFERENCES clinicians(username) ON UPDATE CASCADE,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS auth_sessions_username_idx ON auth_sessions(username);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS patients (
  code varchar(64) PRIMARY KEY,
  name varchar(200) NOT NULL,
  created_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS patient_assignments (
  patient_code varchar(64) NOT NULL REFERENCES patients(code) ON DELETE CASCADE,
  clinician_username varchar(40) NOT NULL REFERENCES clinicians(username) ON UPDATE CASCADE,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  assigned_by varchar(40) NOT NULL,
  PRIMARY KEY (patient_code, clinician_username)
);
CREATE INDEX IF NOT EXISTS patient_assignments_clinician_idx
  ON patient_assignments(clinician_username, patient_code);

CREATE TABLE IF NOT EXISTS assessment_sessions (
  id varchar(128) PRIMARY KEY,
  player_code varchar(128) NOT NULL,
  received_at timestamptz NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  report jsonb NOT NULL CHECK (jsonb_typeof(report) = 'object')
);
CREATE INDEX IF NOT EXISTS assessment_sessions_player_received_idx
  ON assessment_sessions(player_code, received_at DESC);
CREATE INDEX IF NOT EXISTS assessment_sessions_received_idx
  ON assessment_sessions(received_at DESC);

CREATE TABLE IF NOT EXISTS audit_log (
  id uuid PRIMARY KEY,
  occurred_at timestamptz NOT NULL,
  action varchar(80) NOT NULL,
  actor varchar(80) NOT NULL,
  target varchar(128),
  ip_address varchar(80) NOT NULL DEFAULT 'unknown',
  details jsonb NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(details) = 'object')
);
CREATE INDEX IF NOT EXISTS audit_log_occurred_idx ON audit_log(occurred_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_actor_idx ON audit_log(actor, occurred_at DESC);
CREATE INDEX IF NOT EXISTS audit_log_target_idx ON audit_log(target, occurred_at DESC);

COMMIT;
