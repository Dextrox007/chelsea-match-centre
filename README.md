# Chelsea Match Centre

A matchday-poster style HTML/CSS/JS fan project: a huge next-match hero with a
live countdown, Chelsea fixtures and recent results, a Premier League table,
the **Desmond vs Aria prediction game** — pick a score, save it in your
browser, and track bragging rights.

> Unofficial fan project. Not affiliated with Chelsea FC. No club crests or photos —
> text, CSS and SVG only.

**Live demo:** https://dextrox007.github.io/chelsea-match-centre/

## Share card

![Chelsea Match Centre share card](assets/og-image.svg)

The 1200×630 share-preview image used by the Open Graph / Twitter card tags, so
the live link unfurls with a proper matchday poster. (Design image, not a
screenshot. The tags point at `assets/og-image.png`, rendered from the SVG
source, because WhatsApp and Facebook can ignore SVG previews.)

## Features

- **Matchday-poster design** — dark navy, floodlit hero, strong type, tasteful hover states, reduced-motion support
- **Next match hero + live countdown tiles** (days / hours / mins / secs) to kick-off
- **Live match mode** — at kick-off the poster flips to a pulsing LIVE state with
  a clock-estimated minute; it tries the Premier League live score feed in-browser
  and falls back gracefully (the feed is CORS-restricted to premierleague.com, so
  on GitHub Pages the score lands with the next data update)
- **Top scorers** — Chelsea's leading Premier League goalscorers, refreshed by the daily update
- **Team news** — fit / doubt / out list, curated and date-stamped with its source, plus latest official chelseafc.com headlines picked up by the updater; the page warns if editorial content is over 48 hours old
- **Transfer rumours** — reported links labelled rumour / reported / official, each with date, source and link; only "official" is confirmed by Chelsea
- **Share preview** — Open Graph + Twitter card tags with a 1200×630 matchday share image
- **Form guide** (last five, newest first)
- **Prediction face-off** — Desmond vs Aria, saved with `localStorage`;
  exact score = 3 points, correct result = 1 point, settled automatically when a result lands
- **Recent results** and **upcoming fixtures**
- **League table** (Chelsea highlighted, Champions League and relegation zones marked;
  extra columns hide on small screens so it fits a phone without sideways scrolling)
- **Mobile responsive**, accessible contrast and focus states, Chelsea blue with emerald/copper accents

## Data & auto-update

`js/data.js` is refreshed **automatically every two hours** by GitHub
Actions ([`.github/workflows/update-data.yml`](.github/workflows/update-data.yml)),
which runs [`scripts/update-data.mjs`](scripts/update-data.mjs). The script
fetches Chelsea's recent results, upcoming fixtures, top scorers and the Premier League
table from the Premier League's public Pulselive API (the same JSON
premierleague.com uses — no API key or repo secret needed, and nothing is
exposed in the page), validates the data (20 table rows, points/GD arithmetic,
Chelsea present, nothing stale or backwards), and commits `js/data.js` only
when something actually changed.

**Run it manually:** GitHub repo → **Actions** tab → **Update Chelsea data** →
**Run workflow**. Locally: `node scripts/update-data.mjs` (add `--dry-run` to
validate without writing).

**Fallback:** if the API is down or returns invalid/stale data, the script
exits with an error and leaves `js/data.js` untouched — the site keeps serving
the last good snapshot, and the failed run shows in the Actions tab. Editorial content — the Desmond vs Aria deal, team news and transfer
rumours — lives in `scripts/editorial.json` and is merged fresh on every
run, so stale text is never carried forward silently. Each editorial block
carries a `checkedISO` stamp; the page flags anything over 48 hours old.
The updater also scans chelseafc.com's men's news listing for official
team-news / line-up / fitness / contract headlines (Chelsea publish no RSS
feed; this is best-effort and never blocks the data update). This is
near-real-time (two-hourly), not instant.

Initial snapshot verified **21 December 2026** (Europe/London), before Chelsea
v Aston Villa (Mon 21 Dec, 20:00, Stamford Bridge): Chelsea 9th, 23 points
from 15 games, form D-W-W-L-L — and the first auto-update run reproduced it
exactly from the Premier League API.

Prediction deal sealed 18 Dec 2026, settled 21 Dec: Chelsea 0–2 Aston Villa.
Desmond said 4–2 with Jackson scoring; Aria said 2–1 with JP off the bench
for the winner. Neither tiebreaker landed, but Aria was closest (three goals
out to Desmond's four), so the bragging rights are hers. Points stay 0–0 —
neither called the result. Coventry deal settled 27 Dec 2026: Coventry 1–3 Chelsea (João Pedro
hat-trick 7'/56'/62'; Mason-Clark 76'). Aria called 1–3 exactly for
3 points; Desmond called 2–4, correct result for 1 point. Points:
Aria 3, Desmond 1. Bragging rights Aria's; Desmond owes a full-volume
"Blue is the Colour" voice note. Next: Ipswich Town away, 30 Dec, 20:15.

## Run it

No build step, no dependencies.

```bash
git clone https://github.com/Dextrox007/chelsea-match-centre.git
cd chelsea-match-centre
```

Then open `index.html` in a browser, or in **VS Code**: open the cloned folder and use
the Live Server extension (`Go Live`) for auto-reload while you edit.

Clone from VS Code instead: `Ctrl/Cmd + Shift + P` → **Git: Clone** → paste
`https://github.com/Dextrox007/chelsea-match-centre.git` → choose a folder → **Open**.

## Project structure

```
chelsea-match-centre/
├── index.html            # Open Graph / Twitter share tags included
├── assets/
│   ├── og-image.svg      # 1200×630 share-preview design source
│   └── og-image.png      # rendered PNG the preview tags point at
├── css/style.css
├── js/
│   ├── data.js           # fixtures, results, scorers, team news, table (auto-updated daily)
│   └── app.js            # rendering, countdown/live mode, prediction game
├── scripts/
│   ├── update-data.mjs  # fetches + validates Premier League data, merges editorial.json
│   └── editorial.json   # deal, team news, transfer rumours (checkedISO-stamped)
├── .github/workflows/
│   └── update-data.yml  # daily 06:00 UTC + manual Run workflow
└── README.md
```

## Tech

HTML5 · CSS3 (grid, custom properties, media queries) · vanilla JavaScript
(`localStorage`, no framework) · Git/GitHub.

## Roadmap

- [x] Live data via daily GitHub Actions update (Premier League Pulselive API)
- [x] Settle predictions automatically when results land
- [x] Player stats / top scorers section
- [x] Live match mode + share preview image
- [ ] Dark mode toggle
- [x] Publish with GitHub Pages
- [ ] Visitor prediction league (needs a backend)

## Author

Built by **Desmond** ([@Dextrox007](https://github.com/Dextrox007)) as part of building
out his GitHub portfolio.
