import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/libsql/migrator";
import { openDatabase } from "./client.ts";

export async function migrateDatabase(env = process.env) {
  const {client,database} = openDatabase(env);
  try {
    await migrate(database,{migrationsFolder:fileURLToPath(new URL("./migrations/",import.meta.url))});
  } finally {
    client.close();
  }
}
