import { createHash } from "node:crypto";
import { defineConfig, devices } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const directory = mkdtempSync(join(tmpdir(),"mh-e2e-"));
const e2eSecret = "isolated-playwright-only-0123456789-0123456789";
const e2eOwner = "owner@example.test";
const port = 3100;
export default defineConfig({
  testDir:"./tests/e2e",fullyParallel:false,workers:1,timeout:90_000,
  use:{...devices["Desktop Chrome"],baseURL:"http://localhost:"+port,trace:"retain-on-failure",
    launchOptions:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : undefined},
  webServer:{
    command:"pnpm db:migrate && pnpm db:seed && pnpm --filter @mh/web dev --hostname 127.0.0.1 --port "+port,
    url:"http://localhost:"+port+"/fa",reuseExistingServer:false,timeout:120_000,
    env:{MH_E2E:"1",DATABASE_URL:"file:"+join(directory,"test.sqlite"),LOCAL_MEDIA_DIR:join(directory,"media"),
      AUTH_SECRET:e2eSecret,ADMIN_EMAIL:e2eOwner,ADMIN_SETUP_TOKEN_SHA256:createHash("sha256").update("isolated-playwright-activation-code").digest("hex"),
      ADMIN_RECOVERY_TOKEN_SHA256:createHash("sha256").update("ab".repeat(32)).digest("hex"),ADMIN_RECOVERY_EXPIRES_AT:new Date(Date.now()+3_600_000).toISOString(),
      NEXT_PUBLIC_SITE_URL:"http://localhost:"+port,AUTH_URL:"http://localhost:"+port,TURSO_DATABASE_URL:"",BLOB_READ_WRITE_TOKEN:""},
  },
});
