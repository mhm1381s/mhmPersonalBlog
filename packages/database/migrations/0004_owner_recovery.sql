ALTER TABLE owner_credentials ADD COLUMN session_version INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE owner_recovery_tokens (
  digest TEXT PRIMARY KEY NOT NULL,
  used_at INTEGER NOT NULL
);
