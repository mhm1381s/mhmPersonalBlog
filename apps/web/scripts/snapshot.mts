import { mkdtemp, rename, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { migrateDatabase } from "../../../packages/database/migrate.ts";

const directory = await mkdtemp(resolve(".editorial-build-"));
const databaseFile = resolve(directory,"site.sqlite");
const seedEnv = {...process.env,VERCEL:undefined,TURSO_DATABASE_URL:"",DATABASE_URL:"file:"+databaseFile};
try {
  await migrateDatabase(seedEnv);
  // This child process builds from public source only, independent of production configuration.
  const {spawnSync} = await import("node:child_process");
  const child = spawnSync(process.execPath,["--experimental-strip-types","--disable-warning=ExperimentalWarning",
    "scripts/snapshot-seed.mts"],{env:seedEnv,stdio:"inherit"});
  if (child.error) throw child.error;
  if (child.status !== 0) throw new Error("Could not build public editorial snapshot");
  await rename(databaseFile,resolve("editorial/site.sqlite"));
} finally {
  await rm(directory,{force:true,recursive:true});
}
