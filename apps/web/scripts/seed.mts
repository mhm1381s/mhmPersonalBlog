import nextEnv from "@next/env";
import { seedPublicContent } from "./seed-content.mts";
nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
const url = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "file:.local/data.sqlite";
if (process.env.VERCEL || process.env.NODE_ENV === "production" || !url.startsWith("file:")) {
  throw new Error("Optional seed is for local development databases.");
}
await seedPublicContent();
console.log("Public editorial content seeded.");
