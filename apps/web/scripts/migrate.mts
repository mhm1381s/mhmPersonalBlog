import nextEnv from "@next/env";
import { migrateDatabase } from "../../../packages/database/migrate.ts";
nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
await migrateDatabase();
console.log("Migrations applied.");
