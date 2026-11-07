# Revision Hub: to-do

Things to do for https://revision-hub.fr/. Tick them off as they are done, and add new ones at the bottom of a section.
Only the user's own requests live here; the project rules stay in `CLAUDE.md`.

## Domain and hosting

- [ ] Add `www.revision-hub.fr` to the Cloudflare Pages project as a custom domain (same way as `revision-hub.fr`).
- [ ] Redirect the old address https://midterms-revison.netlify.app/ to https://revision-hub.fr/ (see `HANDOFF.md`, section 3).
- [ ] Once that redirect works: retire the build-only repo `ODYXS/revision-hub` (nothing is pushed there any more).
- [ ] Once the site runs on Cloudflare: remove `host/netlify/`, the Netlify branches of `build_site.py` and `dev/devserver.mjs`.
- [ ] Keep the mail records (MX, SPF, DKIM, DMARC, autodiscover) in Cloudflare DNS, untouched (`support@revision-hub.fr`).

## Pricing and accounts

- [ ] Decide when to reopen Pricing (closed since 2 November 2026; `PRICING_OPEN` in `hub/hub.js`).
- [ ] Check the Supabase project is not paused (accounts stop working if it is).

## Content

- [ ] Macroeconomics: add chapter 1 when the course material is given.
- [ ] Composition & Communication Skills (`ccs.html`) and Societal and Global Challenges (`sgc.html`) are hidden: decide whether they come back, and finish their French if so.
- [ ] Check the French of the new text after each change (`tests/french_ui_test.py`).

## Before each release

- [ ] `py build_site.py`, then `py tests/run_all.py` (all green), then ask before pushing to `main`.
- [ ] Check phone widths 360 and 390 px, and desktop 1280 px.

## Uncommitted work to sort out

- [ ] `docs/linkedin/` and `docs/supabase/Nexus-shared-accounts-guide.pdf`: new, not committed. Decide whether they belong in the repo.

## Ideas (not started, ask before building)

- [ ] Paid "exam pass" (Premium Plan). Needs a legal status first (micro-entrepreneur in France).
- [ ] Ads. Needs a cookie-consent banner. Expected revenue is small.

## Design (asked by the user, done 7 November 2026)

- [x] Glass: about 70% frosted glass and 30% subtle optical refraction, with gentle light distortion, edge highlights and reflections, without hurting readability.
- [x] Hub selector: keep it mathematically centred, and adjust the internal spacing, button widths and visual weight of Account / Pricing and Night / Day for symmetrical optical balance.
- [x] Hub central card: refine its dimensions, internal padding, title position and button spacing for better balance and consistency.
- [x] Unified design system across the site: consistent border thicknesses, corner radii, shadow softness, animation durations, icon sizes, typography and spacing.
- [x] One typeface throughout (Manrope, Geist or Plus Jakarta Sans). Hierarchy comes from weight (Light to Bold), size, letter spacing and line height, not from several fonts. Decide first: the site now uses three faces (Geist for display, Atkinson Hyperlegible Next for body, Geist Mono for figures), and Atkinson was chosen for readability.
- [ ] Glass, if it should bend the picture more: the lens strength is `scale` in the `#lgf` filter in `base/base.js` (9 now, 22 before).
- [ ] Still on their own numbers: paddings and font sizes (only gaps, radii, borders, motion, icons and weights follow the shared scale), and the Word / Excel replicas.
