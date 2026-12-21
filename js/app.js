(function () {
  "use strict";
  var DATA = window.CHELSEA_DATA;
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
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { pointsFor: pointsFor, formFor: formFor, loadPredictions: loadPredictions, savePrediction: savePrediction, KEY: KEY };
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
    '<p class="versus">' + nm.home + ' <span>v</span> ' + nm.away + "</p>" +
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
    return "<tr" + cls + "><td>" + r[0] + "</td><td>" + r[1] + "</td><td>" + r.slice(2).join("</td><td>") + "</td></tr>";
  }).join("");

  /* ---------- countdown ---------- */
  var kickoff = new Date(nm.kickoffISO).getTime();
  function tick() {
    var diff = kickoff - Date.now();
    if (diff <= 0) { $("countdown").textContent = "Kick-off time — come on Chelsea!"; return; }
    var d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24,
        m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
    $("countdown").textContent = "Kick-off in " + (d ? d + "d " : "") + h + "h " + m + "m " + s + "s";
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
    }).join("") || '<li class="hint">No predictions saved yet. Tonight: Desmond 4–2, Aria 2–1 — save yours.</li>';
    $("tally").innerHTML = "<span>Desmond <strong>" + totals.Desmond + "</strong></span>" +
      "<span>Aria <strong>" + totals.Aria + "</strong></span>" +
      "<span>" + (totals.Desmond === totals.Aria ? "Level — bragging rights up for grabs" :
        (totals.Desmond > totals.Aria ? "Desmond leads" : "Aria leads")) + "</span>";
  }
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
