# Beacon Advancement Enterprise

Beacon’s marketing site introduces the studio’s services, follows a sample WhatsApp order from message to fulfilment, and lets visitors request a call. The project includes the original artwork, responsive assets, editable components, the server-side inquiry handler and a database migration.

## Run locally

Use Node.js 22.13 or newer. Node 24 LTS also supports the local SQLite preview.

```sh
npm install && npm run dev
```

Open the address printed by Astro. Local form submissions are written to `.sites-runtime/local-inquiries.sqlite`. This development database is ignored by Git and excluded from the handoff.

```sh
npm run build
npm run budget
npm run preview
```

Astro writes the pre-rendered site to `dist/client`. The build also creates a self-contained Worker in `dist/server/index.js`. The preview command serves the compiled site with the local inquiry handler. Dependency versions are recorded in `package-lock.json`.

## Deploy

### Netlify

1. Import this project’s Git repository into Netlify.
2. Enable form detection for the site under Forms. The supplied `netlify.toml` selects `npm run build`, Node 22 and the `dist/client` publish directory.
3. Set `SITE_URL` to the final HTTPS origin if using a custom domain. Netlify’s `URL` provides the default production origin. Rebuild after changing the domain or enabling form detection.
4. Deploy. Send a test inquiry and verify it under **Forms → project-inquiry**. Netlify’s form notifications can email the recipient you configure.

The Netlify build sets the native form action to `/thanks/` and marks the form for Netlify’s build-time detection. Fields and the honeypot are present in the pre-rendered HTML. A static file server without form processing will need its own POST endpoint.

### Hosted Beacon site

The hosted edition serves the Astro output and handles `POST /api/inquiry` in a Worker. Its D1 binding is `DB`; the initial schema and migration history are in `drizzle/`. The hosting workflow applies the migration on publication. The owner can review submissions in the site database’s **inquiries** table. Rows contain the submission date, name, email, company, project description and optional budget. There is no public route to read inquiries.

Submitting the form records the request for follow-up. Booking links lead to that form. Visitors can also contact Addy using the supplied email and prefilled WhatsApp link. Email notifications on the hosted edition would require a delivery provider configured by the owner.

## Edit the website

| Change | Source |
| --- | --- |
| Navigation, services, process, case studies, FAQ and contact details | `src/content.ts` |
| Hero, founder note, contact form, footer, metadata and structured data | `src/pages/index.astro` |
| Brand variables, component styling and breakpoints | `src/styles/site.css` |
| Wordmark and small interface icons | `src/components/Logo.astro` and `Icon.astro` |
| Technology strip and service/project artwork | `src/components/TechStrip.astro`, `ServiceArt.astro` and `WorkArt.astro` |
| Canvas motion, fallback, density and beam alignment | `src/scripts/beam.ts` |
| Workflow, navigation, form and motion preferences | `src/scripts/site.ts` |
| Scroll timing, desktop pinning and Lenis | `src/scripts/motion.ts` |
| Project previews and social sharing artwork | `public/media/` |
| Form validation, persistence and development handler | `server/` and `db/schema.ts` |

The phone number is displayed in Ghanaian national format. The WhatsApp link uses the international form `233203443980` required by click-to-chat URLs.

The approved founder note and the project outlines come from the brief. The example tote order in the simulator is illustrative. The case-study artwork represents each project’s function.

## Owner-supplied content

| Item | Current treatment | How to finish |
| --- | --- | --- |
| WhatsApp commerce project status | **[FILL IN] Project status** in the expanded case study | Replace the `status` string in `src/content.ts` with the verified stage. |
| Addy Bright’s portrait | An initials tile labelled as a portrait placeholder | Add an approved, optimised photo in `public/media/`. Replace the `.portrait` element with an image carrying its dimensions and descriptive alt text. |
| Social accounts | “Social links coming soon” in the footer | Replace that text with verified profile URLs and descriptive link labels when the accounts are ready. |

The Site origin supplies working canonical, Open Graph and sitemap URLs until a custom domain is available.

## Performance and accessibility

- Astro delivers the page as HTML. Native links, case-study disclosures, FAQs and the server-backed form work before the interaction scripts load. Mobile users can reach all sections by scrolling or using the footer navigation.
- The signal tower is rendered into responsive WebP files. Its geometry and static light stay visible during loading or if hardware acceleration is unavailable. A small raw WebGL layer handles the animated beam, perspective grid and drifting particles. A Canvas 2D layer takes over on devices without a usable WebGL context.
- The mobile composition uses a separate crop. The WebGL renderer caps the device pixel ratio at 2, lowers it on touch devices, and uses 800 or 1,200 particles depending on device capability. Visibility changes stop off-screen or background rendering.
- The global motion control pauses ambient effects. Reduced-motion preferences take priority. The small-screen workflow stays unpinned and every demo step can be selected directly.
- GSAP, ScrollTrigger and Lenis are lazy-loaded when motion is enabled. Browser-native controls handle the interactions without a React runtime. Fonts are bundled locally. The dependency licenses for the fonts are included under `licenses/`.
- `npm run budget` measures every generated browser JavaScript chunk with gzip. It fails the build check when the non-WebGL total reaches 180,000 bytes.
- Accessibility features include a skip link, native dialog focus handling, labelled form controls, inline error messages, an announced workflow state, amber focus rings and a page that remains readable with animations disabled.
- Lighthouse scores depend on the deployed host, caching and device profile. The project targets 95+ across the mobile categories. A Lighthouse score and sustained frame rate on a physical Android handset are unverified.

The checked production build contains 53,871 compressed bytes of browser JavaScript plus 2,742 bytes for the lazy visual module. The supplied amber and base navy measure 11.32:1. Muted text on the raised brand surface measures 7.67:1. Dark button text on amber measures 10.05:1.

The desktop and 390-pixel mobile layout were checked in a browser. Workflow replay, keyboard disclosure controls, mobile menu navigation, invalid-form feedback and the local saved inquiry confirmation were exercised. The packaged Worker was tested against an in-memory SQLite database for valid submissions, duplicate retries, missing fields, honeypot handling and the non-JavaScript confirmation redirect.

## Visual assets

The tower is an original generated studio render. Its art direction places a black machined signal tower with an amber Fresnel lens on the right of a deep-navy perspective grid. The left side provides clear space for the headline. The wide, medium and mobile versions and the generated social card are ready to use. The wordmark, system diagrams, case-study illustrations and animated canvas code are included as editable source.

## Complete source tree

See `FILES.txt` for the exact contents of this source package. Dependencies and build outputs can be recreated using the commands above.

