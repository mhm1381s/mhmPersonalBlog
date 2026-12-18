import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { dateLabel, entrySchema, searchText, type EntryInput } from "../packages/core/index";
import {
  addAsset,deleteEntry,detachAsset,findPublic,findPublicAsset,getAdminEntry,listPublic,publishedRoutes,saveEntry,saveProfile,
} from "../packages/database/index";
import { ownerMatches } from "../packages/auth/owner";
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
  it("uses equivalent Persian text forms, Persian dates, and immutable numeric identity", () => {
    expect(searchText("يادگيري كد")).toBe("یادگیری کد");
    expect(dateLabel(Date.UTC(2026,0,22),"fa")).toContain("۱۴۰۴");
    expect(dateLabel(Date.UTC(2026,0,22),"en")).toContain("2026");
    expect(ownerMatches(182164064,"182164064")).toBe(true);
    expect(ownerMatches("mhm1381s","182164064")).toBe(false);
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
