import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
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

let connection: ReturnType<typeof openDatabase> | undefined;
export function db() {
  connection ??= openDatabase();
  return connection.database;
}
