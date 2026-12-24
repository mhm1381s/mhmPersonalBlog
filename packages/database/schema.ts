import { index, integer, primaryKey, sqliteTable, text, uniqueIndex, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Profile } from "@mh/core";

export const entries = sqliteTable("entries", {
  id: text().primaryKey(), kind: text({enum:["projects","articles","journal","gallery","library"]}).notNull(),
  status: text({enum:["draft","published"]}).notNull(),
  visibility: text({enum:["public","private"]}).notNull(),
  featured: integer({mode:"boolean"}).notNull(),
  album: text().references((): AnySQLiteColumn => entries.id, {onDelete:"set null"}),
  repository: text().notNull(), demo: text().notNull(), projectStatus: text("project_status").notNull(),
  createdAt: integer("created_at").notNull(), updatedAt: integer("updated_at").notNull(),
  publishedAt: integer("published_at"), expiresAt: integer("expires_at"),
}, (t) => [
  index("entries_public_idx").on(t.kind,t.status,t.visibility,t.publishedAt),
  index("entries_album_idx").on(t.album),
]);

export const translations = sqliteTable("translations", {
  entryId:text("entry_id").notNull().references(() => entries.id,{onDelete:"cascade"}),
  kind:text({enum:["projects","articles","journal","gallery","library"]}).notNull(),
  locale:text({enum:["en","fa"]}).notNull(), slug:text().notNull(), title:text().notNull(),
  summary:text().notNull(), body:text().notNull(), search:text().notNull(), visible:integer({mode:"boolean"}).notNull().default(true),
}, (t) => [primaryKey({columns:[t.entryId,t.locale]}),uniqueIndex("translations_slug_idx").on(t.kind,t.locale,t.slug)]);

export const terms = sqliteTable("terms", {
  id:text().primaryKey(), type:text({enum:["category","tag"]}).notNull(),
  labels:text({mode:"json"}).$type<{en:string;fa:string}>().notNull(),
});
export const entryTerms = sqliteTable("entry_terms", {
  entryId:text("entry_id").notNull().references(() => entries.id,{onDelete:"cascade"}),
  termId:text("term_id").notNull().references(() => terms.id,{onDelete:"cascade"}),
}, (t) => [primaryKey({columns:[t.entryId,t.termId]}),index("entry_terms_term_idx").on(t.termId)]);

export const assets = sqliteTable("assets", {
  id:text().primaryKey(), key:text().notNull().unique(), filename:text().notNull(),
  mime:text().notNull(), size:integer().notNull(), altEn:text("alt_en").notNull(),
  altFa:text("alt_fa").notNull(), width:integer(), height:integer(), createdAt:integer("created_at").notNull(),
}, (t) => [index("assets_created_idx").on(t.createdAt)]);

export const entryAssets = sqliteTable("entry_assets", {
  entryId:text("entry_id").notNull().references(() => entries.id,{onDelete:"cascade"}),
  assetId:text("asset_id").notNull().references(() => assets.id,{onDelete:"restrict"}),
  position:integer().notNull(),
}, (t) => [primaryKey({columns:[t.entryId,t.assetId]}),index("entry_assets_asset_idx").on(t.assetId)]);

export const settings = sqliteTable("settings", {
  key:text().primaryKey(), value:text({mode:"json"}).$type<Profile>().notNull(), updatedAt:integer("updated_at").notNull(),
});
export const profileAssets = sqliteTable("profile_assets", {
  slot:text().primaryKey(), assetId:text("asset_id").notNull().references(() => assets.id,{onDelete:"restrict"}),
}, (t) => [index("profile_assets_asset_idx").on(t.assetId)]);

export const ownerCredentials = sqliteTable("owner_credentials",{
  id:integer().primaryKey(),passwordHash:text("password_hash").notNull(),
  failures:integer().notNull().default(0),lockedUntil:integer("locked_until").notNull().default(0),
  sessionVersion:integer("session_version").notNull().default(0),
});

export const ownerRecoveryTokens = sqliteTable("owner_recovery_tokens",{
  digest:text().primaryKey(),usedAt:integer("used_at").notNull(),
});
