import { and, asc, desc, eq, exists, gt, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { defaultProfile, locales, searchText, type EntryInput, type Kind, type Locale, type Profile } from "@mh/core";
import { databaseOperation, db } from "./client.ts";
export { hasWritableDatabase } from "./client.ts";
import { assets, entries, entryAssets, entryTerms, ownerCredentials, ownerRecoveryTokens, profileAssets, settings, terms, translations } from "./schema.ts";

export type Asset = typeof assets.$inferSelect;
export type Term = typeof terms.$inferSelect;
export type Entry = typeof entries.$inferSelect;
type Translation = typeof translations.$inferSelect;
export type PublicEntry = Entry & {text:Translation; media:Asset[]; terms:Term[]};
export const pageSize = 9;
const publicEntry = () => and(eq(entries.status,"published"),eq(entries.visibility,"public"),
  or(isNull(entries.expiresAt),gt(entries.expiresAt,Date.now())));
const publicTranslation = eq(translations.visible,true);
const entrySelection = {entry:entries,text:translations};

async function withRelations(rows: {entry:Entry;text:Translation}[]): Promise<PublicEntry[]> {
  const ids = rows.map(({entry}) => entry.id);
  if (!ids.length) return [];
  const [images, labels] = await Promise.all([
    db().select({entryId:entryAssets.entryId,asset:assets}).from(entryAssets)
      .innerJoin(assets,eq(assets.id,entryAssets.assetId)).where(inArray(entryAssets.entryId,ids)).orderBy(asc(entryAssets.position)),
    db().select({entryId:entryTerms.entryId,term:terms}).from(entryTerms)
      .innerJoin(terms,eq(terms.id,entryTerms.termId)).where(inArray(entryTerms.entryId,ids)),
  ]);
  return rows.map(({entry,text}) => ({
    ...entry,text,media:images.filter((r) => r.entryId === entry.id).map((r) => r.asset),
    terms:labels.filter((r) => r.entryId === entry.id).map((r) => r.term),
  }));
}

async function listPublicInternal(kind: Kind, locale: Locale, options: {
  query?:string; term?:string; album?:string; rootsOnly?:boolean; page?:number; limit?:number; chronological?:boolean; stories?:boolean;
} = {}) {
  const limit = options.limit ?? pageSize;
  const termFilter = options.term ? exists(db().select({id:entryTerms.termId}).from(entryTerms)
    .where(and(eq(entryTerms.entryId,entries.id),eq(entryTerms.termId,options.term)))) : undefined;
  const query = options.query ? searchText(options.query) : "";
  const matchesContent = query ? sql`instr(${translations.search}, ${query}) > 0` : undefined;
  const matchesFilename = query && kind === "library" ? exists(db().select({id:assets.id}).from(entryAssets)
    .innerJoin(assets,eq(assets.id,entryAssets.assetId))
    .where(and(eq(entryAssets.entryId,entries.id),sql`instr(lower(${assets.filename}), ${query}) > 0`))) : undefined;
  const rows = await db().select(entrySelection).from(entries).innerJoin(translations,eq(translations.entryId,entries.id))
    .where(and(publicEntry(),publicTranslation,eq(entries.kind,kind),eq(translations.locale,locale),termFilter,
      options.stories ? isNotNull(entries.expiresAt) : isNull(entries.expiresAt),
      or(matchesContent,matchesFilename),
      options.album ? eq(entries.album,options.album) : options.rootsOnly ? isNull(entries.album) : undefined))
    .orderBy(...(options.chronological || kind === "journal" ? [] : [desc(entries.featured)]),desc(entries.publishedAt),asc(entries.id))
    .limit(limit + 1).offset(((options.page ?? 1) - 1) * limit);
  return {items:await withRelations(rows.slice(0,limit)),hasMore:rows.length > limit};
}

async function findPublicInternal(kind: Kind, locale: Locale, slug: string) {
  const rows = await db().select(entrySelection).from(entries).innerJoin(translations,eq(translations.entryId,entries.id))
    .where(and(publicEntry(),publicTranslation,eq(entries.kind,kind),eq(translations.kind,kind),eq(translations.locale,locale),eq(translations.slug,slug))).limit(1);
  return (await withRelations(rows))[0];
}

async function publishedRoutesInternal(limit = 49000) {
  return db().select({entryId:entries.id,kind:entries.kind,locale:translations.locale,slug:translations.slug,updatedAt:entries.updatedAt})
    .from(entries).innerJoin(translations,eq(entries.id,translations.entryId)).where(and(publicEntry(),publicTranslation,isNull(entries.expiresAt)))
    .orderBy(desc(entries.publishedAt)).limit(limit);
}

async function entryLocalizedSlugsInternal(id: string) {
  return db().select({locale:translations.locale,slug:translations.slug}).from(translations)
    .where(and(eq(translations.entryId,id),publicTranslation));
}

async function listTermsInternal() {
  return db().select().from(terms).orderBy(asc(terms.type),asc(terms.id));
}

async function listPublicTermsInternal(kind: Kind, locale: Locale) {
  return db().selectDistinct({id:terms.id,type:terms.type,labels:terms.labels}).from(terms)
    .innerJoin(entryTerms,eq(terms.id,entryTerms.termId)).innerJoin(entries,eq(entries.id,entryTerms.entryId))
    .innerJoin(translations,eq(translations.entryId,entries.id))
    .where(and(publicEntry(),publicTranslation,eq(entries.kind,kind),eq(translations.locale,locale)));
}

async function saveTermInternal(id: string, value: Omit<Term,"id">) {
  await db().insert(terms).values({id,...value}).onConflictDoUpdate({target:terms.id,set:{labels:value.labels}});
}

async function deleteTermInternal(id: string) {
  await db().delete(terms).where(eq(terms.id,id));
}

async function listAdminInternal(kind: Kind, query: string, status: string, page = 1) {
  const filter = and(eq(entries.kind,kind),
    status === "draft" || status === "published" ? eq(entries.status,status) : undefined,
    query ? exists(db().select({id:translations.entryId}).from(translations)
      .where(and(eq(translations.entryId,entries.id),sql`instr(${translations.search}, ${searchText(query)}) > 0`))) : undefined);
  const items = await db().select().from(entries).where(filter).orderBy(desc(entries.updatedAt),asc(entries.id)).limit(31).offset((page-1)*30);
  const ids = items.map((item) => item.id);
  const texts = ids.length ? await db().select().from(translations).where(inArray(translations.entryId,ids)) : [];
  return {items:items.slice(0,30).map((entry) => ({...entry,texts:texts.filter((t) => t.entryId === entry.id)})),hasMore:items.length > 30};
}

async function albumChoicesInternal(locale: Locale) {
  const rows = await db().select({id:entries.id,locale:translations.locale,title:translations.title})
    .from(entries).innerJoin(translations,eq(translations.entryId,entries.id))
    .where(and(eq(entries.kind,"gallery"),isNull(entries.album)))
    .orderBy(asc(translations.title));
  const options = new Map<string,string>();
  for (const row of rows) if (!options.has(row.id) || row.locale === locale) options.set(row.id,row.title);
  return [...options].map(([id,title]) => ({id,title}));
}

async function getAdminEntryInternal(id: string) {
  const [entry] = await db().select().from(entries).where(eq(entries.id,id));
  if (!entry) return undefined;
  const [texts, labels, media] = await Promise.all([
    db().select().from(translations).where(eq(translations.entryId,id)),
    db().select({id:terms.id,type:terms.type}).from(entryTerms).innerJoin(terms,eq(terms.id,entryTerms.termId)).where(eq(entryTerms.entryId,id)),
    db().select({id:entryAssets.assetId}).from(entryAssets).where(eq(entryAssets.entryId,id)).orderBy(asc(entryAssets.position)),
  ]);
  return {...entry,texts,labels,media:media.map((item) => item.id)};
}

async function saveEntryInternal(id: string, input: EntryInput, requireExisting = false) {
  const now = Date.now();
  await db().transaction(async (tx) => {
    const [existing] = await tx.select().from(entries).where(eq(entries.id,id));
    if (requireExisting && !existing) throw new Error("SQLITE_CONSTRAINT: deleted entry");
    if (existing && existing.kind !== input.kind) throw new Error("INVALID_ENTRY");
    if (input.album) {
      const [album] = await tx.select({id:entries.id}).from(entries).where(and(eq(entries.id,input.album),eq(entries.kind,"gallery")));
      if (input.album === id || !album || input.kind !== "gallery") throw new Error("INVALID_ENTRY");
      const [child] = await tx.select({id:entries.id}).from(entries).where(eq(entries.album,id)).limit(1);
      const [parent] = await tx.select({album:entries.album}).from(entries).where(eq(entries.id,input.album));
      if (child || parent.album) throw new Error("INVALID_ENTRY");
    }
    const ids = [...new Set([...(input.category ? [input.category] : []),...input.tags])];
    if (ids.length) {
      const found = await tx.select().from(terms).where(inArray(terms.id,ids));
      if (found.length !== ids.length || found.some((term) => term.type !== (term.id === input.category ? "category" : "tag"))) {
        throw new Error("INVALID_ENTRY");
      }
    }
    const data = {
      status:input.status,visibility:input.visibility,featured:input.featured,album:input.album,
      repository:input.repository,demo:input.demo,projectStatus:input.projectStatus,updatedAt:now,
      publishedAt:input.status === "published" ? existing?.publishedAt ?? now : null,
      // Draft stories keep their format, but the 24-hour clock starts at publication.
      expiresAt:input.story ? input.status === "draft" ? 0 :
        existing?.status === "published" ? existing.expiresAt ?? now+86_400_000 : now+86_400_000 : null,
    };
    if (existing) await tx.update(entries).set(data).where(eq(entries.id,id));
    else await tx.insert(entries).values({id,kind:input.kind,createdAt:now,...data});
    await tx.delete(translations).where(eq(translations.entryId,id));
    for (const locale of locales) {
      const text = input[locale];
      if (text) await tx.insert(translations).values({
        entryId:id,kind:input.kind,locale,...text,visible:text.visible ?? true,slug:searchText(text.slug),
        search:searchText([text.title,text.summary,text.body].join(" ")),
      });
    }
    await tx.delete(entryTerms).where(eq(entryTerms.entryId,id));
    if (ids.length) await tx.insert(entryTerms).values(ids.map((termId) => ({entryId:id,termId})));
    await tx.delete(entryAssets).where(eq(entryAssets.entryId,id));
    const unique = [...new Set(input.media)];
    if (unique.length) await tx.insert(entryAssets).values(unique.map((assetId,position) => ({entryId:id,assetId,position})));
  });
}

async function deleteEntryInternal(id: string, kind: Kind) {
  await db().delete(entries).where(and(eq(entries.id,id),eq(entries.kind,kind)));
}

async function getProfileInternal() {
  const [row] = await db().select().from(settings).where(eq(settings.key,"profile"));
  return row?.value ?? defaultProfile;
}

async function saveProfileInternal(value: Profile) {
  const updatedAt = Date.now();
  await db().transaction(async (tx) => {
    for (const slot of ["portrait","outdoors","resume"] as const) {
      const assetId = value[slot];
      await tx.delete(profileAssets).where(eq(profileAssets.slot,slot));
      if (assetId) {
        const [asset] = await tx.select({mime:assets.mime}).from(assets).where(eq(assets.id,assetId));
        if (!asset || (slot === "resume" ? asset.mime !== "application/pdf" : !asset.mime.startsWith("image/"))) {
          throw new Error("INVALID_ASSET");
        }
        await tx.insert(profileAssets).values({slot,assetId});
      }
    }
    await tx.insert(settings).values({key:"profile",value,updatedAt})
      .onConflictDoUpdate({target:settings.key,set:{value,updatedAt}});
  });
}

async function listAssetsInternal(query = "", limit = 100, offset = 0) {
  return db().select().from(assets).where(query ? sql`instr(lower(${assets.filename}), ${searchText(query)}) > 0` : undefined)
    .orderBy(desc(assets.createdAt),asc(assets.id)).limit(limit).offset(offset);
}

async function findAssetInternal(id: string) {
  const [asset] = await db().select().from(assets).where(eq(assets.id,id));
  return asset;
}

async function findPublicAssetInternal(id: string) {
  const linked = db().select({id:entryAssets.assetId}).from(entryAssets)
    .innerJoin(entries,eq(entries.id,entryAssets.entryId))
    .where(and(eq(entryAssets.assetId,assets.id),publicEntry(),
      exists(db().select({id:translations.entryId}).from(translations)
        .where(and(eq(translations.entryId,entries.id),publicTranslation)))));
  const profile = db().select({id:profileAssets.assetId}).from(profileAssets).where(eq(profileAssets.assetId,assets.id));
  const [asset] = await db().select().from(assets)
    .where(and(eq(assets.id,id),or(exists(linked),exists(profile))));
  return asset;
}

async function addAssetInternal(value: Asset) {
  await db().insert(assets).values(value);
}

async function updateAssetInternal(id: string, altEn: string, altFa: string) {
  await db().update(assets).set({altEn,altFa}).where(eq(assets.id,id));
}

async function detachAssetInternal(id: string) {
  const [asset] = await db().delete(assets).where(eq(assets.id,id)).returning();
  return asset;
}

export const listPublic = databaseOperation(false,listPublicInternal);
export const findPublic = databaseOperation(false,findPublicInternal);
export const publishedRoutes = databaseOperation(false,publishedRoutesInternal);
export const entryLocalizedSlugs = databaseOperation(false,entryLocalizedSlugsInternal);
export const listTerms = databaseOperation(false,listTermsInternal);
export const listPublicTerms = databaseOperation(false,listPublicTermsInternal);
export const saveTerm = databaseOperation(true,saveTermInternal);
export const deleteTerm = databaseOperation(true,deleteTermInternal);
export const listAdmin = databaseOperation(false,listAdminInternal);
export const albumChoices = databaseOperation(false,albumChoicesInternal);
export const getAdminEntry = databaseOperation(false,getAdminEntryInternal);
export const saveEntry = databaseOperation(true,saveEntryInternal);
export const deleteEntry = databaseOperation(true,deleteEntryInternal);
export const getProfile = databaseOperation(false,getProfileInternal);
export const saveProfile = databaseOperation(true,saveProfileInternal);
export const listAssets = databaseOperation(false,listAssetsInternal);
export const findAsset = databaseOperation(false,findAssetInternal);
export const findPublicAsset = databaseOperation(false,findPublicAssetInternal);
export const addAsset = databaseOperation(true,addAssetInternal);
export const updateAsset = databaseOperation(true,updateAssetInternal);
export const detachAsset = databaseOperation(true,detachAssetInternal);

export const getOwnerCredential = databaseOperation(false,async () => {
  const [credential] = await db().select().from(ownerCredentials).where(eq(ownerCredentials.id,1));
  return credential;
});

export const initializeOwnerCredential = databaseOperation(true,async (passwordHash:string) => {
  const [created] = await db().insert(ownerCredentials).values({id:1,passwordHash})
    .onConflictDoNothing().returning({id:ownerCredentials.id});
  return Boolean(created);
});

export const recordOwnerAttempt = databaseOperation(true,async (valid:boolean,now:number,expectedHash:string) => {
  return db().transaction(async (tx) => {
    const [credential] = await tx.select().from(ownerCredentials).where(eq(ownerCredentials.id,1));
    if (!credential || credential.passwordHash !== expectedHash || credential.lockedUntil > now) return false;
    const failures = valid ? 0 : (credential.lockedUntil ? 0 : credential.failures)+1;
    await tx.update(ownerCredentials).set({failures,lockedUntil:failures >= 5 ? now+900_000 : 0})
      .where(eq(ownerCredentials.id,1));
    return valid;
  });
});

/** Atomically consume the recovery code and replace only the owner's credential. */
export const resetOwnerCredential = databaseOperation(true,async (passwordHash:string,digest:string,expiresAt:number) => {
  return db().transaction(async (tx) => {
    const now = Date.now();
    if (!Number.isFinite(expiresAt) || expiresAt <= now || expiresAt > now+86_400_000) return false;
    const [credential] = await tx.select({id:ownerCredentials.id}).from(ownerCredentials).where(eq(ownerCredentials.id,1));
    if (!credential) return false;
    const [used] = await tx.insert(ownerRecoveryTokens).values({digest,usedAt:now})
      .onConflictDoNothing().returning({digest:ownerRecoveryTokens.digest});
    if (!used) return false;
    await tx.update(ownerCredentials).set({passwordHash,failures:0,lockedUntil:0,
      sessionVersion:sql`${ownerCredentials.sessionVersion} + 1`}).where(eq(ownerCredentials.id,1));
    return true;
  });
});
