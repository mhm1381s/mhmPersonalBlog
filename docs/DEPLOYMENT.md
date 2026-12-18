# Deployment

## GitHub and Vercel

After explicit owner approval, create or select the GitHub repository and connect it to Vercel. Start with a private repository if the owner has not chosen repository visibility. Preserve protected branches and use a pull request for changes. The included GitHub Actions workflow verifies lint, types, unit tests, production build, and browser behavior.

Choose Next.js, Root Directory apps/web, and enable access to workspace files outside that directory. Use Node.js 24 and the pinned pnpm version. To have Vercel honor packageManager, set ENABLE_EXPERIMENTAL_COREPACK=1. Use pnpm install --frozen-lockfile for install and pnpm --workspace-root exec turbo run build --filter=@mh/web for the build. Retain the default Next.js output setting. Select main as the production branch if that matches the repository policy.

The requested mhmirzakhani.vercel.app host returned an HTTP 404 in an unauthenticated read-only check. Only Vercel can confirm assignment availability during project setup. Review Vercel Hobby, private Blob, and Turso allowances for the actual account before provisioning. No paid resources are required by the implementation.

## Configuration

| Variable | Use |
| --- | --- |
| NEXT_PUBLIC_SITE_URL | Canonical fully qualified origin for metadata, sitemap, and RSS |
| AUTH_URL | OAuth base origin, matching the registered GitHub callback |
| AUTH_SECRET | High-entropy Auth.js signing and encryption secret |
| AUTH_GITHUB_ID | GitHub OAuth App client ID |
| AUTH_GITHUB_SECRET | GitHub OAuth App client secret |
| ADMIN_GITHUB_ID | Verified immutable GitHub user ID 182164064 for mhm1381s |
| TURSO_DATABASE_URL | Production libSQL database URL |
| TURSO_AUTH_TOKEN | Token for the selected Turso database |
| BLOB_READ_WRITE_TOKEN | Server-only credential for a private Vercel Blob store |
| DATABASE_URL | Optional local SQLite override, normally file:.local/data.sqlite |
| LOCAL_MEDIA_DIR | Optional local file directory override |
| UPLOAD_LIMIT_BYTES | Optional stricter cap, bounded to 4,000,000 bytes on Vercel and 12,000,000 bytes locally |

Use separate Turso databases, private Blob stores, and OAuth credentials for production and test or preview when feasible. GitHub OAuth Apps have a configured callback URL. Register https://ACTUAL_HOST/api/auth/callback/github for the stable host used by that environment. Keep secrets in the platform's environment settings and never send them through chat or commit them.

## Data and smoke checks

1. Configure Turso and set its URL and token in a trusted local environment or secret-backed job. Run pnpm db:migrate from the repository root before serving traffic. Confirm the selected database and retain a backup before applying future migrations. The optional development seed refuses remote databases.
2. Connect a private Blob store. Upload the real images through the CMS after reviewing workplace details. Set their captions and profile roles. Saving a profile image or résumé publishes access to that object. Use draft or private entries for everything awaiting approval.
3. With authorization, create a protected deployment and confirm home, localized routes, GitHub sign-in with the owner, draft visibility, upload, publish, unpublish, RSS, and sitemap. Test with anonymous and non-owner sessions.
4. Assign the production domain after the owner approves public publication and Vercel confirms its availability. Recheck callback, canonical URL, owner access, and anonymous reads on the assigned hostname.

Removing a database entry never removes an attached object automatically. Remove all references and delete the object through the CMS. If a storage deletion fails after the metadata has been removed, delete the orphaned private object from the provider console after reconciling its key with database records.

## Phase 2 editorial deployment

The production build generates a SQLite snapshot from the public, versioned editorial sources. With no remote database configured on Vercel, the site serves that snapshot and the owner console requires a remote database before sign-in. Never deploy a local authoring database. Real CMS edits in production require the Turso, OAuth and private Blob configuration above. Seeded public artwork and worksheets are part of the deployment. The generated editorial WebP images are illustrations, not owner photographs.
