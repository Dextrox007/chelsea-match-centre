#!/usr/bin/env node
/*
 * Chelsea Match Centre — data updater (runs several times a day).
 *
 * Fetches Chelsea's recent results, upcoming fixtures and the Premier League
 * table from the Premier League's public Pulselive API (the same JSON the
 * premierleague.com website uses — no API key or repo secret needed, and no
 * key is ever exposed in the page), validates everything, and only then
 * rewrites js/data.js. If the fetch or validation fails, the script exits
 * non-zero and leaves js/data.js untouched, so the site keeps serving the
 * last good snapshot.
 *
 * Usage: node scripts/update-data.mjs [--dry-run]
 */
import { readFile, writeFile, rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_PATH = path.join(ROOT, "js", "data.js");
const EDITORIAL_PATH = path.join(ROOT, "scripts", "editorial.json");
const DRY_RUN = process.argv.includes("--dry-run");

const BASE = "https://footballapi.pulselive.com/football";
const CHELSEA_TEAM_ID = 4; // Premier League / Pulselive team id for Chelsea
const TZ = "Europe/London";
const HEADERS = {
  "User-Agent": "chelsea-match-centre-updater (GitHub Actions)",
  Origin: "https://www.premierleague.com",
  Referer: "https://www.premierleague.com/",
};

async function fetchJson(url) {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

function fail(msg) {
  throw new Error(msg);
}

function num(v, field) {
  const n = Number(v);
  if (!Number.isFinite(n)) fail(`Non-numeric ${field}: ${JSON.stringify(v)}`);
  return n;
}

function slug(s) {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function fmtDate(d, withTime) {
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, day: "numeric", month: "short", year: "numeric",
  }).format(d);
  if (!withTime) return date;
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d);
  return `${date} · ${time}`;
}

function fmtKickoffLabel(d) {
  const day = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, weekday: "short", day: "numeric", month: "short", year: "numeric",
  }).format(d).replace(",", "");
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d);
  return `${day} · ${time} UK`;
}

function fixtureParts(f) {
  if (!Array.isArray(f.teams) || f.teams.length !== 2) fail("Fixture without exactly two teams");
  const [home, away] = f.teams;
  const names = [home.team?.name, away.team?.name];
  if (!names[0] || !names[1]) fail("Fixture missing team names");
  if (!names.includes("Chelsea")) fail(`Fixture does not involve Chelsea: ${names.join(" v ")}`);
  const d = new Date(num(f.kickoff?.millis, "kickoff.millis"));
  if (Number.isNaN(d.getTime())) fail("Unparseable kickoff time");
  return { home, away, names, d };
}

function mapResult(f) {
  const { home, away, names, d } = fixtureParts(f);
  return {
    id: `${d.toISOString().slice(0, 10)}-${slug(names[0])}-${slug(names[1])}`,
    date: fmtDate(d, false),
    home: names[0],
    away: names[1],
    homeScore: num(home.score, "home score"),
    awayScore: num(away.score, "away score"),
    competition: "Premier League",
    _d: d,
  };
}

function mapFixture(f) {
  const { names, d } = fixtureParts(f);
  return {
    fixtureId: f.id ? num(f.id, "fixture id") : null,
    id: `${d.toISOString().slice(0, 10)}-${slug(names[0])}-${slug(names[1])}`,
    date: fmtDate(d, true),
    home: names[0],
    away: names[1],
    venue: f.ground?.name || "",
    competition: "Premier League",
    _d: d,
    _round: f.gameweek?.gameweek ? num(f.gameweek.gameweek, "gameweek") : null,
  };
}

function mapTable(entries) {
  if (!Array.isArray(entries) || entries.length !== 20) {
    fail(`League table must have 20 rows, got ${entries && entries.length}`);
  }
  const table = entries.map((e) => {
    const o = e.overall || {};
    return [
      num(e.position, "position"),
      String(e.team?.name || ""),
      num(o.played, "played"),
      num(o.won, "won"),
      num(o.drawn, "drawn"),
      num(o.lost, "lost"),
      num(o.goalsFor, "goalsFor"),
      num(o.goalsAgainst, "goalsAgainst"),
      num(o.goalsDifference, "goalsDifference"),
      num(o.points, "points"),
    ];
  });
  table.sort((a, b) => a[0] - b[0]);
  table.forEach((r, i) => {
    const [pos, team, p, w, d, l, gf, ga, gd, pts] = r;
    if (pos !== i + 1) fail(`Table position gap at row ${i}: ${pos}`);
    if (!team) fail(`Table row ${pos} has no team name`);
    if (p !== w + d + l) fail(`${team}: played ${p} != W+D+L ${w + d + l}`);
    if (pts !== 3 * w + d) fail(`${team}: points ${pts} != 3W+D ${3 * w + d}`);
    if (gd !== gf - ga) fail(`${team}: GD ${gd} != GF-GA ${gf - ga}`);
    if (i > 0 && table[i - 1][9] < pts) fail(`Table not sorted by points at ${team}`);
  });
  if (!table.some((r) => r[1] === "Chelsea")) fail("Chelsea missing from league table");
  return table;
}

const POSITIONS = { G: "Goalkeeper", D: "Defender", M: "Midfielder", F: "Forward" };
async function fetchTopScorers(compSeasonId) {
  const url = `${BASE}/stats/ranked/players/goals?page=0&pageSize=8&compSeasons=${compSeasonId}` +
    `&comps=1&teams=${CHELSEA_TEAM_ID}&compCodeForActivePlayer=EN_PR&altIds=true`;
  const d = await fetchJson(url);
  const content = d.stats?.content;
  if (!Array.isArray(content) || !content.length) fail("No Chelsea top scorers returned");
  const scorers = content.map((c) => ({
    rank: num(c.rank, "scorer rank"),
    name: String(c.owner?.name?.display || ""),
    position: POSITIONS[c.owner?.info?.position] || "",
    goals: num(c.value, "scorer goals"),
  }));
  scorers.forEach((p, i) => {
    if (!p.name) fail(`Scorer ${i} has no name`);
    if (p.goals < 0) fail(`${p.name}: negative goals`);
    if (i > 0 && scorers[i - 1].goals < p.goals) fail("Scorers not sorted by goals");
  });
  return scorers;
}

/* Best-effort: latest official Chelsea headlines (team news / line-ups /
 * fitness / contracts) scraped from chelseafc.com's men's news listing.
 * Chelsea publish no RSS feed, so this is a light HTML scan; any failure
 * keeps the previous headlines and never blocks the data update. */
async function fetchOfficialHeadlines() {
  const res = await fetch("https://www.chelseafc.com/en/news/latest-mens-news", {
    headers: { "User-Agent": "chelsea-match-centre-updater (GitHub Actions)" },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from chelseafc.com`);
  const html = await res.text();
  const seen = new Set();
  const out = [];
  const re = /\/en\/news\/article\/([a-z0-9-]+)/g;
  let m;
  while ((m = re.exec(html)) && out.length < 4) {
    const slug = m[1].replace(/-+$/, "");
    const url = "https://www.chelseafc.com/en/news/article/" + slug;
    if (seen.has(url)) continue;
    seen.add(url);
    if (/line-up|team-news|fitness|injur|contract|signs|return|update/.test(slug)) {
      const title = slug.replace(/-\d{6}$/, "").replace(/-/g, " ")
        .replace(/^./, (c) => c.toUpperCase());
      out.push({ title, url });
    }
  }
  if (!out.length) throw new Error("No matching official headlines found");
  return out;
}

async function main() {
  const now = new Date();

  // Current Premier League season id (e.g. 841 for 2026/2027).
  const seasons = await fetchJson(`${BASE}/competitions/1/compseasons?page=0&pageSize=1`);
  const compSeason = seasons.content?.[0];
  if (!compSeason?.id) fail("Could not resolve current Premier League season");
  const seasonLabel = compSeason.label || String(compSeason.id);

  const fixturesUrl = (status, sort) =>
    `${BASE}/fixtures?compSeasons=${compSeason.id}&teams=${CHELSEA_TEAM_ID}` +
    `&page=0&pageSize=10&sort=${sort}&statuses=${status}`;

  const [standings, upcoming, completed] = await Promise.all([
    fetchJson(`${BASE}/standings?compSeasons=${compSeason.id}&altIds=true&detail=2`),
    fetchJson(fixturesUrl("U", "asc")),
    fetchJson(fixturesUrl("C", "desc")),
  ]);

  if (!upcoming.content?.length) fail("No upcoming Chelsea fixtures returned");
  if (!completed.content?.length) fail("No completed Chelsea results returned");

  const fixtures = upcoming.content.map(mapFixture).sort((a, b) => a._d - b._d).slice(0, 5);
  const results = completed.content.map(mapResult).sort((a, b) => b._d - a._d).slice(0, 5);
  const table = mapTable(standings.tables?.[0]?.entries);

  // Sanity: next fixture should not be long past, results should not be future.
  const dayMs = 86400000;
  if (fixtures[0]._d.getTime() < now.getTime() - 2 * dayMs) {
    fail(`Next fixture looks stale: ${fixtures[0].home} v ${fixtures[0].away} on ${fixtures[0].date}`);
  }
  if (results[0]._d.getTime() > now.getTime() + dayMs) {
    fail(`Latest result is in the future: ${results[0].home} v ${results[0].away} on ${results[0].date}`);
  }

  // Editorial content (deal, team news, transfer rumours) lives in
  // scripts/editorial.json — the single source of truth, edited when
  // official news lands. The updater merges it fresh on every run, so
  // stale text is never carried forward silently; checkedISO stamps let
  // the page warn when editorial content ages past 48 hours.
  let existing = "";
  try { existing = await readFile(DATA_PATH, "utf8"); } catch { /* first run */ }
  let editorial = null;
  try {
    editorial = JSON.parse(await readFile(EDITORIAL_PATH, "utf8"));
  } catch (err) {
    console.log(`editorial.json unreadable (${err.message}); preserving previous editorial.`);
  }
  let deal = editorial?.deal || "";
  let teamNews = editorial?.teamNews || [];
  let teamNewsMeta = editorial?.teamNewsMeta || null;
  let rumours = editorial?.rumours || [];
  let rumoursMeta = editorial?.rumoursMeta || null;
  if (!deal || !teamNews.length || !rumours.length) {
    // Fallback: preserve from the existing snapshot rather than blanking.
    const grab = (key, open, close) => {
      const m = existing.match(new RegExp(`"${key}":\\s*(\\${open}[\\s\\S]*?\\n  \\${close})`));
      try { return m ? JSON.parse(m[1]) : null; } catch { return null; }
    };
    if (!deal) { const m = existing.match(/"?deal"?\s*:\s*("(?:[^"\\]|\\.)*")/); if (m) deal = JSON.parse(m[1]); }
    if (!teamNews.length) teamNews = grab("teamNews", "[", "]") || [];
    if (!teamNewsMeta) teamNewsMeta = grab("teamNewsMeta", "{", "}");
    if (!rumours.length) rumours = grab("rumours", "[", "]") || [];
    if (!rumoursMeta) rumoursMeta = grab("rumoursMeta", "{", "}");
  }
  rumours.forEach((r, i) => {
    if (!r.player || !r.source || !r.date || !["rumour", "reported", "official"].includes(r.status)) {
      fail(`Rumour ${i} missing player/source/date or bad status`);
    }
  });

  // Official headlines: best effort, preserve previous on failure.
  let officialHeadlines = [];
  try {
    officialHeadlines = await fetchOfficialHeadlines();
  } catch (err) {
    console.log(`Official headlines fetch failed (${err.message}); preserving previous.`);
    const m = existing.match(/"officialHeadlines":\s*(\[[\s\S]*?\n  \])/);
    try { if (m) officialHeadlines = JSON.parse(m[1]); } catch { officialHeadlines = []; }
  }

  // Top scorers: best effort — if the stats endpoint fails, keep the
  // previous snapshot's scorers rather than failing the whole update.
  let topScorers = [];
  try {
    topScorers = await fetchTopScorers(compSeason.id);
  } catch (err) {
    console.log(`Top scorers fetch failed (${err.message}); preserving previous.`);
    const prevScorers = existing.match(/"topScorers":\s*(\[[\s\S]*?\n  \])/);
    try { if (prevScorers) topScorers = JSON.parse(prevScorers[1]); } catch { topScorers = []; }
  }

  // Cross-check against the existing snapshot: Chelsea's played/points must
  // never go backwards within a season (guards against a stale/wrong source).
  // Skipped when the season label in the old file differs (new season reset).
  const chelsea = table.find((r) => r[1] === "Chelsea");
  const prev = existing.match(/\[(?:\d+),"Chelsea",(\d+),\d+,\d+,\d+,\d+,\d+,-?\d+,(\d+)\]/);
  if (prev && existing.includes(seasonLabel.split(" ").pop())) {
    const prevPlayed = Number(prev[1]);
    const prevPoints = Number(prev[2]);
    if (chelsea[2] < prevPlayed || chelsea[9] < prevPoints) {
      fail(`Source looks stale: Chelsea P${chelsea[2]} Pts${chelsea[9]} vs existing P${prevPlayed} Pts${prevPoints}`);
    }
  }

  const next = fixtures[0];
  const updated = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, day: "numeric", month: "long", year: "numeric",
  }).format(now);

  const data = {
    updated,
    updatedISO: now.toISOString(),
    sourceNote: `Auto-updated ${updated} from the Premier League (Pulselive) API, ${seasonLabel}.`,
    nextMatch: {
      id: next.id,
      fixtureId: next.fixtureId,
      competition: next._round ? `Premier League · Matchday ${next._round}` : "Premier League",
      home: next.home,
      away: next.away,
      venue: next.venue,
      kickoffISO: next._d.toISOString(),
      kickoffLabel: fmtKickoffLabel(next._d),
    },
    deal,
    results: results.map(({ _d, ...r }) => r),
    fixtures: fixtures.map(({ _d, _round, ...f }) => f),
    topScorers,
    teamNews,
    teamNewsMeta,
    rumours,
    rumoursMeta,
    officialHeadlines,
    table,
  };

  const header = `/* Chelsea Match Centre — data snapshot.
   Auto-updated through the day by GitHub Actions (scripts/update-data.mjs) from the
   Premier League Pulselive API (${seasonLabel}).
   Last updated ${updated}, Europe/London. Do not edit by hand — edit the script. */\n`;
  const body = `${header}window.CHELSEA_DATA = ${JSON.stringify(data, null, 2)};\n`;

  // Avoid a daily commit when nothing material changed (ignore date stamps).
  const stripStamps = (s) => s
    .replace(/Last updated [^\n]*/g, "")
    .replace(/"updated": "[^"]*"/g, "")
    .replace(/"sourceNote": "[^"]*"/g, "")
    .replace(/"updatedISO": "[^"]*"/g, "");
  if (existing && stripStamps(existing) === stripStamps(body)) {
    console.log("No material change — js/data.js left untouched.");
    return;
  }

  console.log(`Season: ${seasonLabel}`);
  console.log(`Chelsea: pos ${chelsea[0]}, P${chelsea[2]}, ${chelsea[9]} pts`);
  console.log(`Next: ${next.home} v ${next.away} — ${next.date}`);
  console.log(`Top scorer: ${topScorers[0] ? `${topScorers[0].name} (${topScorers[0].goals})` : "none"}`);
  console.log(`Latest result: ${results[0].home} ${results[0].homeScore}–${results[0].awayScore} ${results[0].away} (${results[0].date})`);

  if (DRY_RUN) {
    console.log("--dry-run: validated OK, js/data.js not written.");
    return;
  }
  const tmp = `${DATA_PATH}.tmp`;
  await writeFile(tmp, body, "utf8");
  await rename(tmp, DATA_PATH);
  console.log("js/data.js updated.");
}

main().catch((err) => {
  console.error(`update-data failed, js/data.js untouched: ${err.message}`);
  process.exit(1);
});
