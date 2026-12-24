# VarVarLinks Golf Co. website

Local preview for Kyle's club repair and custom build workshop in Raeford, North Carolina. Next.js and TypeScript with plain CSS, in `site/`. No accounts, keys or paid services are needed to run it. A password-protected preview runs on Netlify from `site/netlify.toml`. It is uploaded by hand, so pushing to GitHub does not update it. There is no public launch yet.

## Run it

Node 22 or newer, plus ffmpeg for the import step.

```bash
cd site && npm install
```
```bash
npm run import:kit -- /path/to/VarVarWeb
```
```bash
npm run dev
```

Open http://localhost:3000. The import step copies the simplified catalog and makes web versions of the videos. Both land in git-ignored folders, so run it once per checkout. Without it the site still builds, with an empty catalog and no videos.

## Check it

```bash
npm run build && npm run check:public
```
```bash
npm start
```
```bash
npm run qa
```

`qa` needs `npm start` running and a global Playwright. It covers page layout from 320 to 1920 px, keyboard use, focus, contrast, forms, filters, video, and private paths.

The slider has its own motion check in `site/scripts/qa-motion.mjs`. It measures floating parts, every slide change, text, buttons and controls at 24 screen sizes. Run part of the suite with `npm run qa -- motion,widths`.

Lessons for reuse in other sliders are in `docs/product-slider-hero-improvements.md`.

Screenshots go to `site/qa/`. `check:public` fails if private files, the discarded shop name or supplier details reach the output or git.

## Where things live

| To change | Edit |
|---|---|
| Slider words, colors, images, positions | `site/lib/slides.ts` |
| Hero photo | `site/public/images/hero-workshop.webp` and `hero-workshop-mobile.webp` |
| Services, navigation, Instagram | `site/lib/site.ts` |
| Form questions and messages | `site/lib/forms.ts` |
| Catalog source | `site/lib/catalog.ts` |
| Episodes and captions | `site/lib/media.ts`, `site/public/captions/` |
| Brand colors and type | top of `site/app/globals.css` |

## Swap before launch

- **Hero:** STAND-IN, cropped from the generated concept image, 1536 px wide at source. Needs a real shop photo.
- **Slider products:** STAND-IN, drawn locally with three.js (`npm run render:standins`). They are generic parts, not items for sale.
- **Logo:** rebuilt from the business card preview. Needs the original vector artwork.
- **Bench photos and portrait:** frames from episode 01.
- **Captions:** machine transcript, lightly corrected. Kyle should check the wording and confirm the short cut has no speech.

## Needed from Kyle

- Rights to publish both videos, the Titleist footage and his likeness.
- Permission to show the supplier listings, and a check of names and variants. The adapter hides 17 shop supplies and drops a trailing "(Copy)" from names.
- The inspection record layout and what he wants to promise about it.
- Domain, hosting and how requests should arrive. Today the golfer copies the request and sends it on Instagram.
- Remove `robots: noindex` in `site/app/layout.tsx` at launch.
