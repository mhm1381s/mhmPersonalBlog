import { seedPublicContent } from "./seed-content.mts";

if (process.env.VERCEL || process.env.TURSO_DATABASE_URL ||
    !process.env.DATABASE_URL?.startsWith("file:"+process.cwd()+"/.editorial-build-")) {
  throw new Error("Snapshot seeding requires an isolated build database");
}
await seedPublicContent();
