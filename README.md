# Chelsea Match Centre

A clean HTML/CSS/JS fan project: Chelsea fixtures, recent results, a Premier League
table snapshot, a next-match countdown, a form guide, and the **Desmond vs Aria
prediction game** — pick a score, save it in your browser, and track bragging rights.

> Unofficial fan project. Not affiliated with Chelsea FC. No club crests or photos —
> text, CSS and SVG only.

**Live demo:** _placeholder — add the GitHub Pages link here once published_
(`https://dextrox007.github.io/chelsea-match-centre/` if Pages is enabled on `main`).

## Screenshots

_Placeholder — drop screenshots in `docs/` and link them here, e.g._
`![Home](docs/home.png)` · `![Prediction game](docs/predictions.png)` · `![Mobile](docs/mobile.png)`

## Features

- **Next match + live countdown** to kick-off
- **Recent results** and **upcoming fixtures**
- **League table snapshot** (Chelsea highlighted, Champions League and relegation zones marked)
- **Form guide** (last five, newest first)
- **Prediction game** — Desmond vs Aria, saved with `localStorage`;
  exact score = 3 points, correct result = 1 point, settled when a result is added to the data
- **Mobile responsive**, hover effects, Chelsea blue with emerald/copper accents

## Data

Snapshot verified **21 December 2026** (Europe/London), before Chelsea v Aston Villa
(Mon 21 Dec, 20:00, Stamford Bridge): Chelsea 9th, 23 points from 15 games, form D-W-W-L-L.

Sources: Premier League table checked 21 Dec 2026 (The Dugout / LeaguesMap);
fixtures and results cross-checked across Sports Mole, UniqueScores and FootballFinder.

All data lives in [`js/data.js`](js/data.js) so it is easy to update by hand — or swap
that file for a football API fetch later (the rendering code in `js/app.js` only reads
`window.CHELSEA_DATA`).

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
├── css/style.css
├── js/
│   ├── data.js   # fixtures, results, table snapshot (API-ready)
│   └── app.js    # rendering, countdown, prediction game
└── README.md
```

## Tech

HTML5 · CSS3 (grid, custom properties, media queries) · vanilla JavaScript
(`localStorage`, no framework) · Git/GitHub.

## Roadmap

- [ ] Live data from a football API instead of the dated snapshot
- [ ] Settle predictions automatically when results land
- [ ] Player stats / top scorers section
- [ ] Dark mode toggle
- [ ] Publish with GitHub Pages and add screenshots above

## Author

Built by **Desmond** ([@Dextrox007](https://github.com/Dextrox007)) as part of building
out his GitHub portfolio.
