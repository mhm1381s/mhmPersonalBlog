# Deploying MHMirzakhani

The production project is [mhmirzakhani.vercel.app](https://mhmirzakhani.vercel.app). The public sources and licensed study downloads are in mhm1381s/mhmPersonalBlog. Vercel builds apps/web with pnpm using the lockfile. Keep .env.local, working databases, and activation secrets out of Git.

## Owner sign-in

The studio at /fa/admin uses a single owner email and a password. It uses Auth.js Credentials, an encrypted session, a salted scrypt hash, and a database-backed lockout. Set ADMIN_EMAIL to the owner's approved email, AUTH_SECRET to a cryptographically random secret, and AUTH_URL to the production origin. No OAuth application is needed.

For the first activation, generate a unique random code and put its SHA-256 digest in ADMIN_SETUP_TOKEN_SHA256 as a sensitive variable. Deliver the code privately to the owner. The owner enters the email, the code and a fresh password of at least 14 characters at /fa/admin/sign-in. Activation uses a singleton record in the durable database. Remove the setup digest from Vercel settings after activation. Preview and production should use separate storage and credentials.

## Durable storage

- The live site can keep its small SQLite corpus in a **private Vercel Blob** store. Connect the store as BLOB_READ_WRITE_TOKEN and enable MH_BLOB_DATABASE=1. The private SQLite object is initialized from the published build snapshot. Requests read uncompressed snapshots to obtain the strong ETag required for conditional writes, which prevent one instance from overwriting edits made by another. The database and media are persisted outside Vercel's execution filesystem.
- For a larger site, use TURSO_DATABASE_URL and TURSO_AUTH_TOKEN with a separate private Blob store for media. Migrate and explicitly import the published corpus into the target database before switching. Never switch production to an empty database.
- For local use, copy .env.example to apps/web/.env.local, run pnpm db:migrate && pnpm db:seed and activate against a local SQLite database. Use a distinct test code and Auth.js secret locally.
- Production server uploads accept up to 4,000,000 bytes per file. A book or article with a larger file can use the external publication URL field. Public presentation images and the initial SQLite snapshot are packaged from versioned editorial assets.

## Publishing

The studio supports articles, journal posts, 24-hour stories, albums, captioned gallery photos, and library entries. Stories expire 24 hours after publication and leave the public journal strip and article route. Re-publish an expired story by returning it to draft and publishing it again.

Run lint, type checks, unit tests, Playwright and a production build before deploying. Check public gallery and library responses and confirm that the studio rejects unauthenticated access.
