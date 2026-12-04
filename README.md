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

Search, filters, the map, saved homes, accounts, forms and the 3D tours all work. Listings, advisors and articles are illustrative sample content — replace them from the dashboard.

## Backend and admin dashboard

The site still works as plain static files (GitHub Pages, Netlify…), using the bundled
`js/data.js` and browser storage. To get the real backend — database, accounts, leads inbox
and the dashboard — run the included Node server (Node 22.5 or newer, no packages to install):

```
npm start            # or: node server/server.js
```

Then open:

- `http://localhost:8000` — the website, now reading listings and content from the database
- `http://localhost:8000/admin` — the dashboard. The first visit creates the **owner** account.

### What the dashboard does

| Section | What you can do |
|---|---|
| Overview | Active listings and value, new and open leads, accounts, listing views and 3D-tour opens, leads per day, most-viewed listings |
| Listings | Search, filter, sort, bulk publish/unpublish/feature/status/delete; full editor with photos (upload, drag-and-drop, reorder, cover), 3D tour stops with a click-to-place hotspot, map pin, rooms, history, draft/published |
| Leads | Every form on the site lands here: status pipeline (new → contacted → scheduled → won/lost/spam), assign to an advisor, team notes, email/call links, CSV export |
| Site accounts | People who signed up on the site, their saved homes; disable or delete |
| Advisors, Journal, Destinations, Pages | Edit everything the website shows outside listings |
| Team | Add colleagues as **owner**, **editor** or **agent** (agents only see their own leads) |
| Settings | Lead webhook (send each lead to your CRM, Slack or email service), auto-assignment, map tiles |
| Activity | A log of every change made in the dashboard |

### Configuration (environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8000` | Port to listen on |
| `HOST` | `127.0.0.1` | Use `0.0.0.0` on a server |
| `MERIDIAN_DB` | `server/data/meridian.db` | SQLite database file |
| `NODE_ENV` | — | Set to `production` behind HTTPS so the dashboard cookie is `Secure` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | — | Optional: create the owner account at start-up instead of on first visit |

The database is created and filled from `js/data.js` on the first start. `server/data/`
(database and uploaded photos) is git-ignored — back it up on your host.

### Deploying

Any host that runs Node and keeps a disk works: a VPS, Render, Railway or Fly.io with a
persistent volume mounted at `server/data`. Run `npm start` with `HOST=0.0.0.0` and
`NODE_ENV=production`, and put it behind HTTPS (most hosts do this for you).

Security built in: scrypt-hashed passwords, HttpOnly SameSite=Strict dashboard sessions,
a required request header on every dashboard change, role checks on the server, rate-limited
sign-in and forms, upload type checks, and no access to server files over HTTP.
