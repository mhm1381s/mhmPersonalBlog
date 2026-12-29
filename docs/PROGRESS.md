# Progress

Implemented the Next.js workspace, responsive bilingual public site, theme controls, SQLite/libSQL data layer, protected CMS, upload and publication workflows, and route-level SEO. Added an isolated browser harness and local data fixtures. The preview uses verified project seeds and an original monogram. No personal articles, journal posts, photos, or documents have been supplied or invented.

Deployment setup remains dependent on the owner supplying the original images, configuring OAuth, Turso, and private Blob, choosing the GitHub repository, and authorizing publication. GitHub and Vercel were consulted read-only. The Cloud preview is private. A live production deployment and real GitHub OAuth exchange are outside the verified local run.

## Verification

Frozen-lockfile installation, ESLint, TypeScript, four Vitest cases, five Chromium browser scenarios, and the production build passed. Both migrations were applied to the preview SQLite database. Verified desktop and mobile layouts in Persian and English at 375, 390, 768, 1024, 1440, and 1920 pixels. Inspected screenshots of the Persian desktop and mobile themes and the dark English desktop view.

Browser verification covered owner authorization with an isolated Auth.js session, drafts, publishing and unpublishing, localized slugs, upload and download access, responsive gallery images and keyboard lightbox behavior, articles, journal, RSS, library search, and persisted theme and language settings. The compiled server returned HTTP 200 on representative public, localized project, sign-in, sitemap, and RSS routes.

An isolated Lighthouse 13.9 mobile simulation on the compiled Persian homepage scored 95 for performance, 100 for accessibility, and 100 for SEO. The sample used local seed data and no owner photos. A concurrent audit scored 78 for performance while retaining 100 for accessibility and SEO.

## Phase 2

The homepage now foregrounds a bilingual personal journal, interests and social accounts. Seeded editorial copy draws on the owner's stated interests, with no attributed personal events. The gallery has two labelled AI illustrations and the library has three original worksheet templates in FA and EN. The editable profile links use the handle provided by the owner. The release includes a public-content-only snapshot mode for Vercel pending live database configuration.

## Owner recovery

Added bilingual owner password recovery using an expiring, single-use operator-issued secret, atomic credential replacement and session version invalidation. The existing content and media storage remain unchanged. Recovery requires explicitly configured Production variables; no email service or public reset bypass is introduced.

## Public portfolio and article reading

The home feed and article archive explicitly request chronological public translations. The public skin uses scoped tokens and native animation, with motion paused when the hero exits the viewport. The studio keeps its previous palette. The shared Markdown renderer resolves top-level paragraph media references against the current article's image list only. The first attachment is reserved for the cover. The editor offers subsequent images at the current selection. Figure captions follow reading order and unreferenced images appear after the text. No content migration or authorization change is required.

## Motion and neutral color refinement

The second visual pass uses a shared, genuinely neutral #0a0a0a dark canvas and neutral surfaces in both the portfolio and studio, with a cool blue accent and unchanged semantic status colors. The homepage's independent light fields now follow distinct visible paths by CSS alone, including on touch and lower-core devices. Offscreen/tab visibility pauses them, and reduced motion disables them. Section arrivals are staggered, cards respond to the pointer with restrained perspective, and a supplementary non-blocking cursor halo follows mouse movement. Native cursors, keyboard focus, touch and content reading remain intact. No database or content changes.

## Section choreography and filter polish

Each public collection has an original motion composition: editorial unfold and cover reveal, diagonal project tile assembly, journal swing, gallery fan, library glides, and story/interest expansion. The viewport observer rearms only after an element leaves a generous margin, so returning to a section replays the motion without edge flicker. Direction mirrors for Persian and motion distances are shorter on mobile; focus and reduced motion bypass animation. Collection search, category selector, submit and clear controls share 48px dimensions, alignment and gaps, with responsive grid rows on narrow screens. No data or route behavior changes.

## Scroll arrival timing

Scroll-triggered section compositions hold their initial pose instead of starting near the bottom edge. A card enters only once it overlaps the main reading band with sufficient visibility and scroll input has settled for 200 ms. Further scroll events reset the timer; quickly passing a section does not play its animation offscreen. Near-end, focus and reduced-motion handling preserve access to remaining content. Previously chosen animation styles, layout and data remain unchanged.
