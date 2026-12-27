(function () {
  "use strict";
  var DATA = typeof window !== "undefined" ? window.CHELSEA_DATA : null;
  var KEY = "chelsea-match-centre-predictions-v1";
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- pure logic (also unit-testable in Node) ---------- */
  function outcome(home, away) { return home > away ? "H" : home < away ? "A" : "D"; }
  function pointsFor(pred, result) {
    if (!result) return null;
    if (pred.home === result.homeScore && pred.away === result.awayScore) return 3;
    return outcome(pred.home, pred.away) === outcome(result.homeScore, result.awayScore) ? 1 : 0;
  }
  function formFor(results, team) {
    return results.map(function (m) {
      var gf = m.home === team ? m.homeScore : m.awayScore;
      var ga = m.home === team ? m.awayScore : m.homeScore;
      return gf > ga ? "W" : gf < ga ? "L" : "D";
    });
  }
  function loadPredictions(storage) {
    try { return JSON.parse(storage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function savePrediction(storage, pred) {
    var all = loadPredictions(storage).filter(function (p) {
      return !(p.player === pred.player && p.matchId === pred.matchId);
    });
    all.push(pred);
    storage.setItem(KEY, JSON.stringify(all));
    return all;
  }
  /* Match state from kick-off time: pre-match countdown, live window
     (kick-off to +2.5h), then post-match. Minute is an estimate from the
     clock, allowing ~15 min for half-time. */
  var LIVE_WINDOW_MS = 2.5 * 36e5;
  function matchState(nowMs, kickoffMs) {
    var elapsed = nowMs - kickoffMs;
    if (elapsed < 0) return { phase: "pre", msToKickoff: -elapsed };
    if (elapsed <= LIVE_WINDOW_MS) {
      var mins = Math.floor(elapsed / 6e4);
      var label, minute;
      if (mins < 45) { minute = mins + 1; label = minute + "'"; }
      else if (mins < 60) { minute = 45; label = "HT (approx)"; }
      else { minute = Math.min(90, mins - 14); label = minute + "'"; }
      return { phase: "live", minute: minute, minuteLabel: label };
    }
    return { phase: "post" };
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { pointsFor: pointsFor, formFor: formFor, loadPredictions: loadPredictions, savePrediction: savePrediction, matchState: matchState, LIVE_WINDOW_MS: LIVE_WINDOW_MS, KEY: KEY };
    return;
  }

  /* ---------- rendering ---------- */
  var chelseaRow = DATA.table.filter(function (r) { return r[1] === "Chelsea"; })[0];
  function ordinal(n) {
    var s = ["th", "st", "nd", "rd"], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  $("dataStamp").textContent = "Data snapshot: " + DATA.updated +
    (chelseaRow ? " · Chelsea " + ordinal(chelseaRow[0]) + ", " + chelseaRow[9] + " pts from " + chelseaRow[2] : "");
  $("sourceLine").textContent = DATA.sourceNote;
  $("dealText").textContent = DATA.deal;

  var nm = DATA.nextMatch;
  $("nextMatch").innerHTML =
    '<p class="comp">' + nm.competition + "</p>" +
    '<p class="versus">' + nm.home + ' <span class="v">v</span> ' + nm.away + "</p>" +
    '<p class="meta">' + nm.kickoffLabel + " · " + nm.venue + "</p>";

  $("formGuide").innerHTML = formFor(DATA.results, "Chelsea").map(function (r) {
    return '<i class="badge ' + r.toLowerCase() + '">' + r + "</i>";
  }).join("");

  function matchLine(m, score) {
    return "<li><div><strong>" + m.home + (score ? " " + m.homeScore + "–" + m.awayScore + " " : " v ") + m.away +
      '</strong><small>' + m.date + (m.venue ? " · " + m.venue : "") + " · " + m.competition + "</small></div>" +
      (score ? '<span class="pill">' + formFor([m], "Chelsea")[0] + "</span>" : "") + "</li>";
  }
  $("resultsList").innerHTML = DATA.results.map(function (m) { return matchLine(m, true); }).join("");
  $("fixturesList").innerHTML = DATA.fixtures.map(function (m) { return matchLine(m, false); }).join("");

  $("tableBody").innerHTML = DATA.table.map(function (r) {
    var cls = r[1] === "Chelsea" ? ' class="chelsea"' : (r[0] >= 18 ? ' class="drop"' : (r[0] <= 4 ? ' class="ucl"' : ""));
    var cells = r.slice(2).map(function (v, i) {
      return "<td" + (i >= 1 && i <= 5 ? ' class="opt"' : "") + ">" + v + "</td>";
    }).join("");
    return "<tr" + cls + "><td>" + r[0] + "</td><td>" + r[1] + "</td>" + cells + "</tr>";
  }).join("");

  /* ---------- top scorers + team news ---------- */
  var scorers = DATA.topScorers || [];
  $("scorersList").innerHTML = scorers.map(function (p) {
    return '<li><span class="rank">' + p.rank + '</span><span class="who"><strong>' + p.name +
      "</strong><small>" + (p.position || "") + '</small></span><span class="goals">' + p.goals +
      "<small>goals</small></span></li>";
  }).join("") || '<li class="hint">Scorer data lands with the next daily update.</li>';
  $("scorersNote").textContent = scorers.length
    ? "Premier League goals this season, via the data update (" + DATA.updated + ")." : "";

  var news = DATA.teamNews || [];
  $("newsList").innerHTML = news.map(function (n) {
    return '<li><span class="tag ' + n.status + '">' + n.status + "</span><div><strong>" + n.player +
      "</strong><p>" + n.note + "</p></div></li>";
  }).join("") || '<li class="hint">No team news recorded right now.</li>';
  function freshness(meta, label) {
    if (!meta) return "";
    var txt = "Checked " + meta.checked + (meta.source ? " · Source: " + meta.source : "");
    if (meta.checkedISO) {
      var ageH = (Date.now() - new Date(meta.checkedISO).getTime()) / 36e5;
      if (ageH > 48) txt += " · ⚠ " + label + " may be stale — last checked over 48 hours ago.";
      else if (ageH > 24) txt += " · Checked over a day ago — treat with care until the next update.";
    }
    return txt;
  }
  $("newsNote").textContent = freshness(DATA.teamNewsMeta, "Team news");
  if (DATA.teamNewsMeta && DATA.teamNewsMeta.sourceUrl) {
    $("newsNote").innerHTML += ' · <a href="' + DATA.teamNewsMeta.sourceUrl + '" rel="noopener">Official source</a>';
  }
  if (DATA.officialHeadlines && DATA.officialHeadlines.length) {
    $("newsList").innerHTML += DATA.officialHeadlines.map(function (h) {
      return '<li><span class="tag official">official</span><div><strong><a href="' + h.url + '" rel="noopener">' +
        h.title + "</a></strong><p>Latest from chelseafc.com, picked up by the data update.</p></div></li>";
    }).join("");
  }

  /* ---------- transfer rumours ---------- */
  var rumours = DATA.rumours || [];
  var dirLabel = { in: "linked in", out: "linked out", stay: "staying" };
  $("rumoursList").innerHTML = rumours.map(function (r) {
    return '<li><span class="tag ' + r.status + '">' + r.status + '</span><div><strong>' + r.player +
      ' <small class="dir">' + (dirLabel[r.direction] || r.direction) + " · " + r.club + "</small></strong><p>" + r.note +
      '</p><p class="src">' + r.date + " · " + r.source +
      (r.url ? ' · <a href="' + r.url + '" rel="noopener">Read</a>' : "") + "</p></div></li>";
  }).join("") || '<li class="hint">No rumours recorded right now.</li>';
  $("rumoursNote").textContent = (DATA.rumoursMeta ? DATA.rumoursMeta.note + " " : "") +
    freshness(DATA.rumoursMeta, "Rumours");

  /* ---------- countdown / live match mode ---------- */
  var kickoff = new Date(nm.kickoffISO).getTime();
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var liveScoreKnown = null;
  function fetchLiveScore() {
    /* Best effort: Pulselive only allows premierleague.com origins, so this
       is expected to be CORS-blocked on GitHub Pages and fall back below. */
    var url = "https://footballapi.pulselive.com/football/fixtures?teams=4&page=0&pageSize=5&sort=asc&statuses=L";
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (d) {
      var f = (d.content || []).filter(function (x) {
        return nm.fixtureId ? x.id === nm.fixtureId
          : x.teams && x.teams.map(function (t) { return t.team.name; }).join() === [nm.home, nm.away].join();
      })[0];
      if (f) liveScoreKnown = { home: f.teams[0].score, away: f.teams[1].score };
      return liveScoreKnown;
    }).catch(function () { return null; });
  }
  var livePollStarted = false;
  function tick() {
    var st = matchState(Date.now(), kickoff);
    var poster = document.querySelector(".poster");
    if (st.phase === "pre") {
      var diff = st.msToKickoff;
      $("cdD").textContent = pad(Math.floor(diff / 864e5));
      $("cdH").textContent = pad(Math.floor(diff / 36e5) % 24);
      $("cdM").textContent = pad(Math.floor(diff / 6e4) % 60);
      $("cdS").textContent = pad(Math.floor(diff / 1e3) % 60);
      $("kickoffNote").textContent = "Until kick-off";
      $("nextTitle").textContent = "Next match";
      return;
    }
    $("cdD").textContent = $("cdH").textContent = $("cdM").textContent = $("cdS").textContent = "00";
    if (st.phase === "live") {
      poster.classList.add("is-live");
      $("nextTitle").textContent = "Match in progress";
      $("liveBox").hidden = false;
      $("liveMinute").textContent = "· " + st.minuteLabel;
      $("liveScore").textContent = liveScoreKnown
        ? nm.home + " " + liveScoreKnown.home + "–" + liveScoreKnown.away + " " + nm.away
        : nm.home + " v " + nm.away;
      $("liveNote").textContent = liveScoreKnown
        ? "Live score via Premier League data. Minute is a clock estimate."
        : "Minute is a clock estimate. Live score feed is blocked in-browser, so the score lands with the next data update — predictions settle then.";
      $("kickoffNote").textContent = "Come on Chelsea!";
      if (!livePollStarted) {
        livePollStarted = true;
        fetchLiveScore().then(tick);
        setInterval(function () { fetchLiveScore().then(tick); }, 60000);
      }
      return;
    }
    /* post-match */
    poster.classList.remove("is-live");
    $("liveBox").hidden = true;
    $("nextTitle").textContent = "Latest match";
    $("kickoffNote").textContent = "Full time — result and next fixture land with the next data update.";
  }
  tick(); setInterval(tick, 1000);

  /* ---------- prediction game ---------- */
  var select = $("matchSelect");
  select.innerHTML = DATA.fixtures.map(function (f) {
    return '<option value="' + f.id + '">' + f.home + " v " + f.away + " (" + f.date + ")</option>";
  }).join("");

  function matchById(matchId) {
    return DATA.fixtures.concat(DATA.results).filter(function (x) { return x.id === matchId; })[0];
  }
  function resultFor(matchId) {
    var f = matchById(matchId);
    if (!f || f.homeScore === undefined) return null;
    return f;
  }
  function renderPredictions() {
    var all = loadPredictions(window.localStorage);
    var totals = { Desmond: 0, Aria: 0 };
    $("savedList").innerHTML = all.map(function (p) {
      var pts = pointsFor(p, resultFor(p.matchId));
      if (pts !== null) totals[p.player] = (totals[p.player] || 0) + pts;
      var f = matchById(p.matchId);
      var label = f ? f.home + " v " + f.away : p.matchId;
      return "<li><strong>" + p.player + "</strong> · " + label + " · " + p.home + "–" + p.away +
        (pts === null ? ' <span class="pill pending">pending</span>' : ' <span class="pill">' + pts + " pts</span>") + "</li>";
    }).join("") || '<li class="hint">No predictions saved yet — pick the next match above and save yours.</li>';
    var verdict = totals.Desmond === totals.Aria ? "Level — bragging rights up for grabs" :
      (totals.Desmond > totals.Aria ? "Desmond leads" : "Aria leads");
    function fighter(name, pts, other) {
      return '<div class="fighter' + (pts > other ? " leading" : "") + '"><span class="name">' + name +
        '</span><span class="pts">' + pts + ' <small>pts</small></span></div>';
    }
    $("tally").innerHTML = fighter("Desmond", totals.Desmond, totals.Aria) +
      '<div class="mid">' + verdict + "</div>" + fighter("Aria", totals.Aria, totals.Desmond);
  }
  function syncScoreLabels() {
    var f = matchById(select.value);
    if (f) { $("homeLabel").textContent = f.home; $("awayLabel").textContent = f.away; }
  }
  select.addEventListener("change", syncScoreLabels);
  syncScoreLabels();
  $("predictionForm").addEventListener("submit", function (e) {
    e.preventDefault();
    savePrediction(window.localStorage, {
      player: $("player").value,
      matchId: select.value,
      home: Number($("homeScore").value),
      away: Number($("awayScore").value),
      savedAt: new Date().toISOString()
    });
    renderPredictions();
  });
  renderPredictions();
})();
