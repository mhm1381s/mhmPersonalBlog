import { AsyncLocalStorage } from "node:async_hooks";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createClient } from "@libsql/client";
import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "./schema.ts";

export function openDatabase(env: NodeJS.ProcessEnv = process.env) {
  const url = env.TURSO_DATABASE_URL || env.DATABASE_URL || "file:.local/data.sqlite";
  const local = url.startsWith("file:");
  if (env.VERCEL === "1" && local) throw new Error("Set a hosted database for Vercel");
  if (local && url !== "file::memory:") mkdirSync(dirname(resolve(url.slice(5))), {recursive:true});
  const client = createClient({url,authToken:env.TURSO_AUTH_TOKEN,intMode:"number"});
  return {client,database:drizzle(client,{schema})};
}

function packagedFile() {
  const relative = "editorial/site.sqlite";
  const source = [resolve(relative),resolve("apps/web",relative)].find(existsSync);
  if (!source) throw new Error("The public editorial snapshot was not included in the build");
  return source;
}

function localCopy(file:string) {
  return openDatabase({DATABASE_URL:"file:"+file,NODE_ENV:"production"});
}

function packagedDatabase() {
  const file = join(mkdtempSync("/tmp/mh-editorial-"),"site.sqlite");
  copyFileSync(packagedFile(),file);
  return localCopy(file);
}

function remoteSql() {
  return Boolean(process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL);
}

function blobDatabase() {
  return process.env.VERCEL === "1" && process.env.MH_BLOB_DATABASE === "1" &&
    Boolean(process.env.BLOB_READ_WRITE_TOKEN) && !remoteSql();
}

export function hasWritableDatabase() {
  return process.env.VERCEL !== "1" || remoteSql() || blobDatabase();
}

type Connection = ReturnType<typeof openDatabase>;
const scoped = new AsyncLocalStorage<Connection["database"]>();
const blobKey = "studio/editorial-v1.sqlite";
let connection:Connection|undefined;

export function db() {
  const database = scoped.getStore();
  if (database) return database;
  if (blobDatabase()) throw new Error("Blob database operations require a storage scope");
  connection ??= process.env.VERCEL === "1" && !remoteSql() ? packagedDatabase() : openDatabase();
  return connection.database;
}

let loading:Promise<Awaited<ReturnType<typeof loadBlob>>|null>|undefined;
async function loadBlob() {
  // Blob's compressed responses can carry a weak ETag, which cannot be used for If-Match.
  const result = await get(blobKey,{access:"private",useCache:false,headers:{"accept-encoding":"identity"}});
  if (!result || result.statusCode !== 200) return null;
  return {etag:result.blob.etag,bytes:new Uint8Array(await new Response(result.stream).arrayBuffer())};
}

async function snapshot() {
  loading ??= loadBlob().finally(() => {loading = undefined;});
  return loading;
}

function migrationFolder() {
  const folder = [resolve("../../packages/database/migrations"),resolve("packages/database/migrations")]
    .find((path) => existsSync(join(path,"meta/_journal.json")));
  if (!folder) throw new Error("Database migrations are missing");
  return folder;
}

export function databaseOperation<Args extends unknown[],Result>(write:boolean, fn:(...args:Args)=>Promise<Result>) {
  return async (...args:Args):Promise<Result> => {
    if (!blobDatabase() || scoped.getStore()) return fn(...args);
    for (let attempt=0;attempt<(write ? 3 : 1);attempt++) {
      const current = await snapshot();
      if (write && current && !/^"[^"]+"$/.test(current.etag)) {
        throw new Error("The studio snapshot did not include a strong ETag");
      }
      const directory = mkdtempSync("/tmp/mh-studio-");
      const file = join(directory,"site.sqlite");
      let copy:Connection|undefined;
      try {
        if (current) writeFileSync(file,current.bytes,{mode:0o600});
        else copyFileSync(packagedFile(),file);
        copy = localCopy(file);
        await migrate(copy.database,{migrationsFolder:migrationFolder()});
        const result = await scoped.run(copy.database,() => fn(...args));
        if (write) {
          await copy.client.execute("PRAGMA wal_checkpoint(TRUNCATE)");
          copy.client.close();
          copy = undefined;
          try {
            await put(blobKey,readFileSync(file),{access:"private",addRandomSuffix:false,contentType:"application/octet-stream",
              ...(current ? {allowOverwrite:true,ifMatch:current.etag} : {allowOverwrite:false})});
          } catch (error) {
            if (error instanceof BlobPreconditionFailedError ||
                (!current && error instanceof Error && /already exists/i.test(error.message))) continue;
            throw error;
          }
        }
        return result;
      } finally {
        copy?.client.close();
        rmSync(directory,{recursive:true,force:true});
      }
    }
    throw new Error("SQLITE_CONSTRAINT: another update changed the studio. Try again.");
  };
}
