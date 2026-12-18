CREATE TABLE entries (
  id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('projects','articles','journal','gallery','library')),
  status TEXT NOT NULL CHECK(status IN ('draft','published')), visibility TEXT NOT NULL CHECK(visibility IN ('public','private')),
  featured INTEGER NOT NULL CHECK(featured IN (0,1)), album TEXT REFERENCES entries(id) ON DELETE SET NULL,
  repository TEXT NOT NULL, demo TEXT NOT NULL, project_status TEXT NOT NULL,
  created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, published_at INTEGER,
  UNIQUE(id,kind)
);
--> statement-breakpoint
CREATE INDEX entries_public_idx ON entries(kind,status,visibility,published_at);
--> statement-breakpoint
CREATE INDEX entries_album_idx ON entries(album);
--> statement-breakpoint
CREATE TABLE translations (
  entry_id TEXT NOT NULL, kind TEXT NOT NULL, locale TEXT NOT NULL CHECK(locale IN ('en','fa')), slug TEXT NOT NULL,
  title TEXT NOT NULL, summary TEXT NOT NULL, body TEXT NOT NULL, search TEXT NOT NULL,
  PRIMARY KEY(entry_id,locale), FOREIGN KEY(entry_id,kind) REFERENCES entries(id,kind) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX translations_slug_idx ON translations(kind,locale,slug);
--> statement-breakpoint
CREATE TABLE terms (id TEXT PRIMARY KEY NOT NULL, type TEXT NOT NULL CHECK(type IN ('category','tag')), labels TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE entry_terms (
  entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  term_id TEXT NOT NULL REFERENCES terms(id) ON DELETE CASCADE, PRIMARY KEY(entry_id,term_id)
);
--> statement-breakpoint
CREATE INDEX entry_terms_term_idx ON entry_terms(term_id);
--> statement-breakpoint
CREATE TABLE assets (
  id TEXT PRIMARY KEY NOT NULL, key TEXT NOT NULL UNIQUE, filename TEXT NOT NULL, mime TEXT NOT NULL,
  size INTEGER NOT NULL CHECK(size > 0), alt_en TEXT NOT NULL, alt_fa TEXT NOT NULL,
  width INTEGER, height INTEGER, created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX assets_created_idx ON assets(created_at);
--> statement-breakpoint
CREATE TABLE entry_assets (
  entry_id TEXT NOT NULL REFERENCES entries(id) ON DELETE CASCADE,
  asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE RESTRICT, position INTEGER NOT NULL,
  PRIMARY KEY(entry_id,asset_id)
);
--> statement-breakpoint
CREATE INDEX entry_assets_asset_idx ON entry_assets(asset_id);
--> statement-breakpoint
CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE profile_assets (
  slot TEXT PRIMARY KEY NOT NULL, asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE RESTRICT
);
--> statement-breakpoint
CREATE INDEX profile_assets_asset_idx ON profile_assets(asset_id);
