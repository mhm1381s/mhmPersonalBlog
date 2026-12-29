import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { dateLabel, entrySchema, searchText, type EntryInput } from "../packages/core/index";
import {
  addAsset,deleteEntry,detachAsset,findPublic,findPublicAsset,getAdminEntry,listPublic,publishedRoutes,saveEntry,saveProfile,initializeOwnerCredential,getOwnerCredential,resetOwnerCredential,recordOwnerAttempt,
} from "../packages/database/index";
import { makePasswordHash, ownerMatches, passwordMatches, setupCodeMatches, recoveryDigest, recoveryCodeMatches } from "../packages/auth/owner";
import { migrateDatabase } from "../packages/database/migrate";
import { defaultProfile } from "../packages/core/index";
import { prepareUpload, removeAsset, readAsset, writeAsset } from "../packages/storage/index";

const first = "b24cc884-4a63-4d34-a54c-8a4c3594711f";
const second = "fabf49cd-67fe-4ee7-81c3-51f217e93772";
const fileId = "c8463a26-dba5-4ba2-9515-96b4fffb760e";
const input:EntryInput = {
  kind:"articles",status:"draft",visibility:"public",featured:false,category:null,tags:[],album:null,media:[],
  repository:"",demo:"",projectStatus:"",
  fa:{slug:"برنامه-نویسی",title:"يادگيري",summary:"آموزش",body:"نمونهٔ محتوای آزمایشی."},
};

let directory:string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(),"mh-test-"));
  vi.stubEnv("TURSO_DATABASE_URL","");
  vi.stubEnv("DATABASE_URL","file:"+join(directory,"test.sqlite"));
  vi.stubEnv("LOCAL_MEDIA_DIR",join(directory,"media"));
  vi.stubEnv("BLOB_READ_WRITE_TOKEN","");
  vi.stubEnv("VERCEL","");
  await migrateDatabase();
  await migrateDatabase();
});
afterAll(async () => {vi.unstubAllEnvs();await rm(directory,{force:true,recursive:true});});

describe("localized content and ownership", () => {
  it("uses equivalent Persian text forms, Persian dates, and the configured owner email", () => {
    expect(searchText("يادگيري كد")).toBe("یادگیری کد");
    expect(dateLabel(Date.UTC(2026,0,22),"fa")).toContain("۱۴۰۴");
    expect(dateLabel(Date.UTC(2026,0,22),"en")).toContain("2026");
    expect(ownerMatches("OWNER@example.test","owner@example.test")).toBe(true);
    expect(ownerMatches("other@example.test","owner@example.test")).toBe(false);
    expect(ownerMatches(undefined,undefined)).toBe(false);
  });

  it("validates links and allows a single translation", () => {
    expect(entrySchema.safeParse(input).success).toBe(true);
    expect(entrySchema.safeParse({...input,fa:undefined}).success).toBe(false);
    expect(entrySchema.safeParse({...input,repository:"javascript:alert(1)"}).success).toBe(false);
  });

  it("keeps a private file inaccessible until its entry is public and immediately revokes it on unpublish", async () => {
    const file = await prepareUpload(new File(["test document"],"document.txt",{type:"text/plain"}));
    const {data,...metadata} = file;
    await writeAsset(file.key,data,file.mime);
    await addAsset({...metadata,id:fileId,altEn:"",altFa:"",size:data.byteLength,createdAt:Date.now()});
    const draft = {...input,media:[fileId]};
    await saveEntry(first,draft);
    expect((await getAdminEntry(first))?.status).toBe("draft");
    expect(await findPublicAsset(fileId)).toBeUndefined();
    expect(await findPublic("articles","fa","برنامه-نویسی")).toBeUndefined();
    await saveEntry(first,{...draft,status:"published",visibility:"private"});
    expect(await findPublicAsset(fileId)).toBeUndefined();
    await saveEntry(first,{...draft,status:"published",en:{slug:"test-article",title:"Test article",summary:"",body:"Draft translation",visible:false}});
    expect((await getAdminEntry(first))?.texts).toHaveLength(2);
    expect(await findPublic("articles","en","test-article")).toBeUndefined();
    expect(await findPublicAsset(fileId)).toMatchObject({id:fileId});
    expect(await readAsset(file.key)).toEqual(new Uint8Array(data));
    expect((await listPublic("articles","fa",{query:"یادگیری"})).items).toHaveLength(1);
    expect((await listPublic("articles","en")).items).toHaveLength(0);
    expect(await publishedRoutes()).toHaveLength(1);
    await expect(saveEntry(second,{...input,status:"published"})).rejects.toThrow();
    expect(await getAdminEntry(second)).toBeUndefined();
    await expect(detachAsset(fileId)).rejects.toThrow();
    await saveEntry(first,draft);
    expect(await findPublicAsset(fileId)).toBeUndefined();
    expect(await publishedRoutes()).toHaveLength(0);
    await expect(saveProfile({...defaultProfile,portrait:fileId})).rejects.toThrow();
    await deleteEntry(first,"articles");
    await detachAsset(fileId);
    await removeAsset(file.key);
    expect(await readAsset(file.key)).toBeNull();
  });

  it("rejects spoofed images, executable extensions, and non-UTF-8 documents", async () => {
    await expect(prepareUpload(new File(["fake"],"evil.png",{type:"image/png"}))).rejects.toThrow();
    await expect(prepareUpload(new File(["fake"],"evil.html",{type:"text/html"}))).rejects.toThrow();
    await expect(prepareUpload(new File([new Uint8Array([0xff])],"evil.txt",{type:"text/plain"}))).rejects.toThrow();
  });
});


it("rejects incorrect setup codes and compares salted owner passwords",async () => {
  const {createHash} = await import("node:crypto");
  const code = "isolated-unit-activation-code";
  const digest = createHash("sha256").update(code).digest("hex");
  expect(setupCodeMatches(code,digest)).toBe(true);
  expect(setupCodeMatches("wrong",digest)).toBe(false);
  const hash = await makePasswordHash("a local test password");
  expect(hash).not.toContain("a local test password");
  expect(await passwordMatches("a local test password",hash)).toBe(true);
  expect(await passwordMatches("another local test password",hash)).toBe(false);
});

it("removes expired stories from the public strip and direct links without deleting the entry",async () => {
  const id = "46f0bd00-4b6d-4969-95e3-7beeda763bff";
  const now = new Date("2026-12-17T10:00:00Z");
  vi.useFakeTimers({toFake:["Date"]});
  vi.setSystemTime(now);
  try {
    await saveEntry(id,{kind:"journal",status:"published",visibility:"public",featured:false,story:true,
      category:null,tags:[],media:[],album:null,repository:"",demo:"",projectStatus:"",
      en:{title:"A temporary update",slug:"a-temporary-update",summary:"",body:"Today."}});
    expect((await listPublic("journal","en",{stories:true})).items).toHaveLength(1);
    expect((await listPublic("journal","en")).items).toHaveLength(0);
    expect(await findPublic("journal","en","a-temporary-update")).toBeTruthy();
    vi.setSystemTime(new Date(now.getTime()+86_400_000));
    expect((await listPublic("journal","en",{stories:true})).items).toHaveLength(0);
    expect(await findPublic("journal","en","a-temporary-update")).toBeUndefined();
    expect(await getAdminEntry(id)).toBeTruthy();
  } finally {vi.useRealTimers();await deleteEntry(id,"journal");}
});

it("allows one recovery, rejects expiry and replay, and revokes the old credential",async () => {
  const {createHash} = await import("node:crypto");
  const code = "ab".repeat(32);
  const digest = createHash("sha256").update(code).digest("hex");
  const expires = Date.now()+60_000;
  const old = await makePasswordHash("old test password only");
  const fresh = await makePasswordHash("new test password only");
  expect(recoveryDigest(digest,new Date(expires).toISOString())).toBe(digest);
  expect(recoveryDigest(digest,new Date(Date.now()-1000).toISOString())).toBeUndefined();
  expect(recoveryDigest(digest,new Date(Date.now()+172_800_000).toISOString())).toBeUndefined();
  expect(recoveryCodeMatches("wrong",digest)).toBe(false);
  expect(recoveryCodeMatches(code,digest)).toBe(true);
  expect(await resetOwnerCredential(fresh,digest,expires)).toBe(false);
  expect(await initializeOwnerCredential(old)).toBe(true);
  for (let i=0;i<5;i++) await recordOwnerAttempt(false,Date.now(),old);
  expect((await getOwnerCredential())?.lockedUntil).toBeGreaterThan(Date.now());
  expect(await resetOwnerCredential(fresh,digest,Date.now()-1)).toBe(false);
  expect(await resetOwnerCredential(fresh,digest,expires)).toBe(true);
  expect(await resetOwnerCredential(old,digest,expires)).toBe(false);
  expect(await recordOwnerAttempt(true,Date.now(),old)).toBe(false);
  expect(await getOwnerCredential()).toMatchObject({passwordHash:fresh,sessionVersion:1,failures:0,lockedUntil:0});
  expect(await passwordMatches("old test password only",fresh)).toBe(false);
  expect(await passwordMatches("new test password only",fresh)).toBe(true);
});

it("keeps a featured archive behind newer public translations and paginates search",async()=>{
  const ids = Array.from({length:5},()=>crypto.randomUUID());
  try {
    for(const [i,id] of ids.entries()){
      await saveEntry(id,{...input,featured:i===0,status:i===3?"draft":"published",visibility:i===4?"private":"public",
        en:{title:"Temporal fixture "+i,slug:"temporal-"+i,summary:"",body:"Chronology example",visible:true},fa:undefined});
      await new Promise(resolve=>setTimeout(resolve,5));
    }
    const options={chronological:true,limit:2,query:"Temporal fixture"};
    const page=await listPublic("articles","en",options);
    expect(page.items.map(row=>row.id)).toEqual([ids[2],ids[1]]);
    expect(page.hasMore).toBe(true);
    expect((await listPublic("articles","en",{...options,page:2})).items.map(row=>row.id)).toEqual([ids[0]]);
  } finally {for(const id of ids)await deleteEntry(id,"articles")}
});
