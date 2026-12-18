# Working on MHMirzakhani

- Use strict TypeScript and Server Components by default. Keep browser state with the interaction that owns it. Keep CMS queries in the database workspace and owner checks in the auth workspace.
- Render text through the shared Markdown component. Validate owner mutations with Zod, enforce authorization in handlers and actions, and keep uploads outside the repository. Never forward a private Blob URL to a client.
- Use locale-prefixed URLs, Persian by default, RTL for Persian, LTR for English and code. Store translations independently. Keep locale strings in the i18n workspace.
- Use the semantic CSS tokens, readable system typography, and restrained monochrome styling. Preserve keyboard focus, touch targets, theme contrast, and reduced-motion behavior.
- Keep owner facts and projects verifiable. Use the actual owner images after approval, with metadata removed. Never seed invented personal material or put secrets or private uploads in Git.
- Run lint, type checking, Vitest, Playwright, and a production build before releases. Never create remotes, provision paid resources, or publish without the owner's authorization.
- Read the relevant module and the progress document before editing. Prefer narrowly scoped changes and update affected tests and documentation.
