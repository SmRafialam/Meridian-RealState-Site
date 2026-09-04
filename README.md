# Meridian — Private Residential Brokerage

A single-page marketing site for **Meridian**, a fictional luxury residential real-estate brokerage. Editorial, high-end design built as one self-contained static `index.html`.

**Live design** — open `index.html` in any browser, or serve the folder:

```bash
python -m http.server 8000
# then visit http://localhost:8000
```

## What's inside

The page is a full brokerage experience in a single file:

- **Header** — sticky nav (Buy / Rent / Sell / New Development / Advisors / Journal)
- **Hero** — headline + multi-field property search bar
- **Marquee stats** — sales volume, markets, advisors, median close
- **Destinations** — Aspen, Côte d'Azur, Palm Jumeirah, Lake Como, Sentosa Cove
- **Featured residences** — six listing cards with price, specs and advisor
- **Map search** — filter rail (price, beds, property type, amenities), result list and a map with price pins
- **Listing presentation** — gallery, key facts, tabs, advisor card and a financing estimate
- **Advisors** — the team
- **Journal** — notes from the market desk
- **CTA + footer** — valuation request and site map

## Tech

- Plain **HTML + CSS**, no build step and no framework
- Type: **Bodoni Moda** (display), **Jost** (body), **IBM Plex Mono** (labels) via Google Fonts
- Palette: cream `#F6F3EE`, ink `#1A1613`, bronze `#8A6A3E` / `#C8A97A`
- Photography from [Unsplash](https://unsplash.com)
- Responsive down to mobile

## Notes

The interactive controls (search, filters, save hearts) are presentational in this static build — the design is the deliverable. All content is illustrative and fictional.
