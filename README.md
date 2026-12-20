# Position Xero Experience

An independently coded rebuild of the [Position Xero experience](https://www.positionxero.com/experience) using Vite, plain JavaScript and Three.js.

## Design and interaction

- The reference supplied the typography, layout and scroll beats. The rebuild self-hosts Archivo, Inter and IBM Plex Mono and uses one timeline for the refractive X, pinned chapters, gallery and Services transition.
- Five chapter starts matched in WebKit at 390 × 667, 820 × 1180, and 1280 × 720. At desktop size, Proof, Position Zero, Calculator, Method, and Services start at 2,692, 8,956, 10,468, 12,340, and 15,436 px in both builds.
- The glass, lighting, rotations and artwork are independent recreations. The opening wordmark has separate framing for narrow phones and short landscape screens. The Services artwork and some text wrapping differ from the reference.
- The rebuild adds a clickable **Scroll to explore** cue, a top progress line, and gallery navigation by button, card click, drag or swipe. It preserves reading position when 3D loads or motion preferences change. On short screens, the wheel scrolls clipped chapter text before advancing the scene.

## Cold-opening transfer

| Measure                | Live reference | Rebuild |
| ---------------------- | -------------: | ------: |
| Transferred data       |        1.35 MB |  264 kB |
| Completed requests     |             28 |       7 |
| Transferred JavaScript |         378 kB |  148 kB |
| Cross-origin requests  |              2 |       0 |

The rebuild used **80% fewer transferred bytes and 75% fewer requests** in the opening. These are medians from two cold Chromium navigations per build at each of 390 × 667 and 1280 × 720, measured over the first eight seconds with the browser cache disabled. The desktop and phone figures round to the same values.

The reference transferred about 781 kB of images during that window. The rebuild generates its opening textures locally and loads the gallery image when Proof is reached. The headline and controls stay visible during the opening construction animation. The renderer reduces its internal resolution under sustained frame pressure.

## Mobile Lighthouse

| Metric                   | Live reference |        Rebuild |
| ------------------------ | -------------: | -------------: |
| Performance              |         31, 31 |         46, 42 |
| Largest Contentful Paint |   7.7 s, 7.7 s |   4.3 s, 4.9 s |
| Total Blocking Time      | 30.1 s, 25.6 s | 10.0 s, 13.7 s |
| Accessibility            |       100, 100 |       100, 100 |
| Best Practices           |         77, 77 |       100, 100 |
| SEO                      |       100, 100 |         63, 63 |

Measured December 20, 2026. Lighthouse 13.5 ran twice per build in mobile simulation with headless Chrome and SwiftShader. The reference ran over HTTPS and the rebuild ran as a local production preview.

An earlier local run scored **69 for Performance**, with a 2.5 s LCP and 1.4 s of blocking time. The table uses the later paired runs.

The rebuild scored **63 for SEO** because the required `noindex` meta tag failed the crawlability check. All other scored SEO audits passed. Vercel is configured to send the same directive in a response header.

## Run locally

Use Node.js 22.12 or later. Open `/experience` on the URL Vite prints.

```sh
npm ci
npm run dev
```

## Tests

```sh
npm test
npx playwright install chromium webkit
npm run test:browser
```

The six unit tests cover scroll timing and the revenue calculation. Playwright serves the production build locally and runs 34 tests in desktop Chromium and phone-emulated WebKit. Those tests cover gallery navigation, page-wide scroll snapping, short screens and rotation, reduced motion, and the localized offer. They also check the no-JavaScript fallback, `noindex` metadata, and that links stay on the preview page.
