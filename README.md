# ebikerackfit.com

Static eBike-to-hitch-rack fitment lookup for [ebikerackfit.com](https://ebikerackfit.com).

The site uses only the verified dataset in `data/fitment-data.json`. Null weights, wheelbases, tire limits, and hitch ratings are shown as Verify and never treated as a guaranteed pass.

## Local build and test

```bash
npm ci
npm test
npm run build
npm run check-links
npm run preview
```

`npm run build` writes the static site to `dist/` (and mirrors it to `public/`):

- `/` interactive fitment checker
- `/tools/hitch-weight-calculator/` hitch weight calculator
- `/bikes/` and 40 bike pages
- `/racks/` and 15 rack pages
- `/methodology/`, `/about/`, `/privacy/`, and `/terms/`
- `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/data/fitment.json`
- `CNAME` (`ebikerackfit.com`) and `.nojekyll` for GitHub Pages

`npm run preview` serves `dist/` at http://127.0.0.1:4173.

## GitHub Pages

Pushes to `main` run `.github/workflows/pages.yml`. The workflow installs with `npm ci`, runs tests and link checks, builds `dist/`, and deploys that folder with GitHub Pages. The custom domain is set by `dist/CNAME`.

## Fitment rules

- Direct Fit requires published numbers for weight, tire width, wheelbase, hitch size, fenders, and frame.
- Battery removal can rescue a bike that is over the tray limit with the battery and within it without the battery.
- Fat-tire kits and step-through adapters are named from the dataset.
- Amazon buttons appear only when `amazon_asin` is present. The Associates tag is the `AMAZON_TAG` constant in `src/fitment.mjs`.
