# Architecture

The pnpm and Turborepo workspace contains one deployable application. The Next.js App Router serves themed, localized public routes and a protected owner interface. Next-intl provides EN and FA dictionaries, and the document root sets locale and direction. Public pages use server rendering and live database reads so publication changes take effect immediately.

## Persistence

Drizzle targets libSQL. Local usage is persistent SQLite. Vercel deployments require Turso, with no production file-database fallback. Parent entries store publication and visibility. Translation rows are unique by kind, locale, and slug, and each can stay private while another is public. Foreign keys protect media associations and cascade taxonomy and translation joins. Content edits and publication changes update the full set of relations in one transaction. Galleries can include album entries with child photo entries, and can link multiple photos directly.

Media bytes live in a local directory outside public assets or in an access-private Vercel Blob store. The database keeps UUIDs, dimensions, sizes, captions, and object keys. A media request checks the live publication and profile references, with a verified owner session for all other cases. Browser and intermediary response caching is disabled so unpublishing also revokes subsequent anonymous downloads. Uploads are size-bounded, validated, and renamed. Sharp re-encodes accepted images as metadata-free WebP and stores smaller variants. The Next.js image loader selects a responsive variant through the same authorization route. File deletion first removes access through the database and rejects files referenced by any content or profile.

## Auth and editorial rendering

Auth.js uses GitHub OAuth and short-lived JWT sessions. Both provider profile ID and the provider account ID must match ADMIN_GITHUB_ID. The owner check is repeated for protected screens, mutations, and unpublished files. Keep AUTH_URL and the deployment origin aligned. The login endpoint is inactive when OAuth configuration is incomplete.

Markdown uses React Markdown with GFM and syntax highlighting. Raw HTML and embedded Markdown images are disabled. Attach images via the CMS media picker. A file's public access is independent of its assigned caption and cannot be granted by guessing a file URL.

Public indexes paginate and use localized metadata, structured data, RSS, and a sitemap. Public database indexes cover publication, localized slugs, and media relations. The owner upload throttle is instance-local. The first release intentionally limits server uploads to preserve the Vercel request budget.
