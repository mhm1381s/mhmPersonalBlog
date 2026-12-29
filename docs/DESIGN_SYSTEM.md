# Design system

The homepage uses an asymmetric opening and compact project cards. Inner pages use an editorial reading column, chronological journal, photographic albums, and a compact dashboard. The MH monogram is original and appears in the navigation and the right-hand homepage panel until an owner portrait is selected.

Semantic CSS custom properties centralize canvas, surfaces, borders, text, controls, and status colors. The dark theme uses a #0a0a0a neutral canvas, neutral charcoal surfaces, cool blue interaction accents and neutral white text. The same color tokens drive the studio and public pages; status colors remain semantic. The light theme uses near-white surfaces, charcoal text, and distinct border contrast. The theme switch supports dark, light, and the operating system setting.

English uses local Segoe UI Variable or Segoe UI, followed by the operating system sans-serif fonts. Chromium reported Segoe UI on Microsoft Learn, Open Sans for the ASP.NET marketing page body, and Space Grotesk for its heading. This site follows the owner’s preference for locally available Segoe UI. Persian uses the OFL-licensed Vazirmatn variable WOFF2 assets via Fontsource. Code uses Cascadia Code or Consolas when installed. English/Persian layout uses CSS logical properties and code blocks stay LTR.

The content container is capped at 1160px. At 940px the header switches to a mobile menu. At 760px the hero and dashboard collapse, and at 520px dense content grids become single-column. Layout spacing is based on 4px and 8px steps, and interactive controls typically have 44px targets. Visible keyboard focus, semantic landmarks, progressively disclosed mobile navigation, and reduced-motion styles are shared across routes.

Visual guidance was drawn from the requested monochrome engineering and editorial references, Taste Skill, and UI UX Pro Max. The supplied brief's typography and photo requirements take precedence.

The public hero uses independently animated light fields that pause offscreen and in hidden tabs. Section entry, card tilt/spotlight and the supplementary mouse halo progressively enhance native controls; reduced motion and touch do not require pointer-dependent behavior. All content stays visible without JavaScript.
