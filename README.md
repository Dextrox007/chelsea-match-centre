# Chelsea Match Centre

A matchday-poster style HTML/CSS/JS fan project: a huge next-match hero with a
live countdown, Chelsea fixtures and recent results, a Premier League table,
the **Desmond vs Aria prediction game** — pick a score, save it in your
browser, and track bragging rights — plus a **[Business Ideas](business-ideas.html)**
page where Desmond and Aria collect business ideas to explore.

> Unofficial fan project. Not affiliated with Chelsea FC. No club crests or photos —
> text, CSS and SVG only.

**Live demo:** https://dextrox007.github.io/chelsea-match-centre/
**Business Ideas:** https://dextrox007.github.io/chelsea-match-centre/business-ideas.html

## Screenshots

_Placeholder — drop screenshots in `docs/` and link them here, e.g._
`![Home](docs/home.png)` · `![Prediction game](docs/predictions.png)` · `![Mobile](docs/mobile.png)`

## Features

- **Matchday-poster design** — dark navy, floodlit hero, strong type, tasteful hover states, reduced-motion support
- **Next match hero + live countdown tiles** (days / hours / mins / secs) to kick-off
- **Form guide** (last five, newest first)
- **Prediction face-off** — Desmond vs Aria, saved with `localStorage`;
  exact score = 3 points, correct result = 1 point, settled automatically when a result lands
- **Recent results** and **upcoming fixtures**
- **League table** (Chelsea highlighted, Champions League and relegation zones marked;
  extra columns hide on small screens so it fits a phone without sideways scrolling)
- **[Business Ideas page](business-ideas.html)** — starter idea cards (pitch, why it
  could work, first step) plus an add-your-own-idea form saved in `localStorage`, with delete
- **Mobile responsive**, accessible contrast and focus states, Chelsea blue with emerald/copper accents

## Data & auto-update

`js/data.js` is refreshed **automatically every day at 06:00 UTC** by GitHub
Actions ([`.github/workflows/update-data.yml`](.github/workflows/update-data.yml)),
which runs [`scripts/update-data.mjs`](scripts/update-data.mjs). The script
fetches Chelsea's recent results, upcoming fixtures and the Premier League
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
the last good snapshot, and the failed run shows in the Actions tab. The
Desmond vs Aria deal text in `js/data.js` is preserved across updates.

Initial snapshot verified **21 December 2026** (Europe/London), before Chelsea
v Aston Villa (Mon 21 Dec, 20:00, Stamford Bridge): Chelsea 9th, 23 points
from 15 games, form D-W-W-L-L — and the first auto-update run reproduced it
exactly from the Premier League API.

Tonight's prediction deal, sealed 18 Dec 2026: Desmond — Chelsea 4–2 Aston Villa,
Jackson scoring against Chelsea. Aria — Chelsea 2–1, JP off the bench with the winner.
Closest wins if neither is exact; those scorers are the tiebreakers.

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
├── index.html
├── business-ideas.html   # Desmond & Aria business-idea brainstorming page
├── css/style.css
├── js/
│   ├── data.js           # fixtures, results, table (auto-updated daily)
│   ├── app.js            # rendering, countdown tiles, prediction game
│   └── business-ideas.js # starter ideas + add/delete your own (localStorage)
├── scripts/
│   └── update-data.mjs  # fetches + validates Premier League data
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
- [ ] Player stats / top scorers section
- [ ] Dark mode toggle
- [ ] Publish with GitHub Pages and add screenshots above

## Author

Built by **Desmond** ([@Dextrox007](https://github.com/Dextrox007)) as part of building
out his GitHub portfolio.
