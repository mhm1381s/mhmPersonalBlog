import { copyFileSync, existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema.ts";

export function openDatabase(env: NodeJS.ProcessEnv = process.env) {
  const url = env.TURSO_DATABASE_URL || env.DATABASE_URL || "file:.local/data.sqlite";
  const local = url.startsWith("file:");
  if (env.VERCEL === "1" && local) throw new Error("Set TURSO_DATABASE_URL for a Vercel database");
  if (local && url !== "file::memory:") mkdirSync(dirname(resolve(url.slice(5))), {recursive:true});
  const client = createClient({url,authToken:env.TURSO_AUTH_TOKEN, intMode:"number"});
  return {client, database:drizzle(client,{schema})};
}

function packagedDatabase() {
  const relative = "editorial/site.sqlite";
  const source = [resolve(relative),resolve("apps/web",relative)].find(existsSync);
  if (!source) throw new Error("The public editorial snapshot was not included in the build");
  const directory = mkdtempSync(join("/tmp","mh-editorial-"));
  const file = join(directory,"site.sqlite");
  copyFileSync(source,file);
  // The application disables owner operations on this deployment mode.
  return openDatabase({DATABASE_URL:"file:"+file,NODE_ENV:"production"});
}

let connection: ReturnType<typeof openDatabase> | undefined;
export function db() {
  connection ??= process.env.VERCEL === "1" && !process.env.TURSO_DATABASE_URL && !process.env.DATABASE_URL
    ? packagedDatabase() : openDatabase();
  return connection.database;
}
