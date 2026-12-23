# RK Rent V3

Static Finnish-language demo at [GitHub Pages](https://galantfin.github.io/rahtikeisarit/rkrent-v3/). Built on V2. Serve the repository root with `python -m http.server 3010` and open `http://localhost:3010/rkrent-v3/`. No build step or external runtime dependencies.

- `booking.js` orchestrates the calendar, mobile dock, expanded sheet and checkout. `picker.js` displays Finnish dates and 24-hour times using accessible button grids in a separate dialog. The mobile dock has its own layout row. Its presence reduces the scrollport instead of obscuring controls. Narrow landscape devices use a second column.
- `motion.js` and `motion.css` provide Web Animations, CSS and scroll-linked effects. The Sprinter section uses native sticky positioning. The page respects reduced motion.
- Original photographs, fonts, catalogue, rate logic and Supabase client are retained from V2. The browser draft uses a V3-specific session key. Both versions access the same inventory and notification system. **No SQL migration or backend provisioning is needed.** See the [V2 backend documentation](../rkrent-v2/README.md) for rate and inventory assumptions. A test booking holds the unit for up to 30 minutes and sends an email through the existing demo integration.

## Read-only checks

Use a recent Node version for `node tests/time.mjs`. With Playwright for Python, Chromium and WebKit installed, run `python tests/smoke.py` and `python tests/responsive.py`. The smoke script accepts the URL as the first argument. The responsive script reads SITE. Both scripts avoid booking submissions.
