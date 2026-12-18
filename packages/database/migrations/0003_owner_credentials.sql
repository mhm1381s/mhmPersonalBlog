CREATE TABLE owner_credentials (
  id INTEGER PRIMARY KEY,
  password_hash TEXT NOT NULL,
  failures INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0
);
