# MHMirzakhani

A bilingual personal website and single-owner publishing workspace for Mohammad Hossein Mirzakhani. The public site has sections for projects, articles, journal posts, photography, and downloadable resources. The CMS manages translations, publication, profile settings, and files.

## Local setup

Requirements are Node.js 24 LTS and pnpm 11.25.0. Run the following from the monorepo root:

    pnpm install --frozen-lockfile
    cp .env.example apps/web/.env.local
    pnpm db:migrate
    pnpm db:seed
    pnpm dev

Open http://localhost:3000. The optional local seed inserts three verified public GitHub projects. It leaves existing entries intact. The website works with an empty database after migration. Local data defaults to apps/web/.local/data.sqlite and uploads to apps/web/.local/media. Keep those directories in backups if you use the local CMS for real content.

Open /admin for owner sign-in. Populate AUTH_SECRET, AUTH_GITHUB_ID, AUTH_GITHUB_SECRET, and ADMIN_GITHUB_ID in apps/web/.env.local before testing with a real GitHub OAuth App. The development callback is http://localhost:3000/api/auth/callback/github. See [Deployment](docs/DEPLOYMENT.md) for all settings and production callbacks.

## Commands

| Command | Purpose |
| --- | --- |
| pnpm db:migrate | Apply committed Drizzle SQL migrations |
| pnpm db:seed | Insert verified public projects into a local development database |
| pnpm dev | Start the Next.js application |
| pnpm lint | Run ESLint |
| pnpm typecheck | Run strict TypeScript checks |
| pnpm test | Run Vitest against an isolated SQLite database and file store |
| pnpm exec playwright install chromium | Install the Playwright browser |
| pnpm test:e2e | Run browser tests against an isolated app, database, and file store |
| pnpm build | Build the web workspace with Turborepo |
| pnpm start | Run the compiled build |

Set PLAYWRIGHT_CHROMIUM_EXECUTABLE for a preinstalled compatible Chromium. Browser tests use an isolated Auth.js session signed with a fixture key supplied only to the test process and test web server. The real GitHub OAuth exchange requires configured credentials.

## Project map

- apps/web contains the Next.js App Router application, localized pages, CMS, and route handlers.
- packages/core holds content validation and profile defaults. packages/database owns schema, migrations, and queries. packages/auth configures Auth.js. packages/storage abstracts persistent files. packages/i18n holds EN/FA interface strings.
- docs contains the [specification](docs/PROJECT_SPEC.md), [architecture](docs/ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md), [progress](docs/PROGRESS.md), and [deployment guide](docs/DEPLOYMENT.md).

Vercel settings, optional migration steps, and the publication checklist are in [Deployment](docs/DEPLOYMENT.md).
