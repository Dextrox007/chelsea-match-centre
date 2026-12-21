(function () {
  "use strict";
  var KEY = "business-ideas-v1";
  var $ = function (id) { return document.getElementById(id); };

  var STARTERS = [
    { category: "Tech / App", title: "Shift Pay Tracker for agency workers",
      pitch: "Log shifts, breaks and overtime in seconds and see estimated pay before payday — built for warehouse and agency work.",
      why: "Agency pay is confusing and payslips are hard to check. A simple tracker solves a real, weekly pain.",
      first: "Build the free web version, use it for real shifts, then ask five co-workers to try it." },
    { category: "Football / Sport", title: "Prediction mini-league for friends",
      pitch: "A private score-prediction league for a group chat: pick scores, automatic points, bragging-rights table.",
      why: "This site already proves the game works. Groups want it without spreadsheets or arguments.",
      first: "Run one league with friends for a month and see who actually keeps playing." },
    { category: "Local service", title: "Mobile car detailing subscription",
      pitch: "Monthly exterior-and-interior clean at home or work, booked by text, same detailer every time.",
      why: "Busy people hate queueing at car washes. Subscriptions turn one-off jobs into steady income.",
      first: "Detail three cars for friends, photograph before/after, price a founding-member offer." },
    { category: "Food", title: "Weekend home-food pre-orders",
      pitch: "Small-batch weekend meals ordered in advance through a simple page — cook to order, zero waste.",
      why: "Pre-orders remove the guesswork of a food stall: you cook exactly what is already sold.",
      first: "One menu, one weekend, ten portions. Sell out before scaling anything." },
    { category: "Tech / App", title: "Booking assistant for barbers & salons",
      pitch: "A simple booking page plus reminders that cut no-shows for small barbershops and salons.",
      why: "No-shows cost small shops real money, and big booking platforms charge them for the privilege.",
      first: "Interview three local barbers about how they take bookings today." },
    { category: "Content / Media", title: "Matchday content for local teams",
      pitch: "Posters, line-up graphics and short clips for grassroots football teams who have no designer.",
      why: "Every local team wants to look pro on socials; almost none can afford an agency.",
      first: "Make a free sample pack for one team and ask what they would pay monthly." }
  ];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function card(idea, mine, index) {
    return '<article class="card idea-card"><div class="idea-top"><span class="cat">' + esc(idea.category) +
      '</span><span class="status' + (mine ? " mine" : "") + '">' + (mine ? "Your idea" : "To explore") + "</span></div>" +
      "<h3>" + esc(idea.title) + "</h3><p>" + esc(idea.pitch) + "</p>" +
      (idea.why ? '<p class="why"><strong>Why it could work:</strong> ' + esc(idea.why) + "</p>" : "") +
      (idea.first ? '<p class="first"><strong>First step:</strong> ' + esc(idea.first) + "</p>" : "") +
      (mine ? '<button type="button" class="delete-idea" data-delete="' + index + '">Delete</button>' : "") +
      "</article>";
  }
  $("starterIdeas").innerHTML = STARTERS.map(function (i) { return card(i, false); }).join("");

  function load() {
    try { return JSON.parse(window.localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function renderMine() {
    var mine = load();
    $("myIdeas").innerHTML = mine.length
      ? '<div class="idea-grid" style="padding-left:0;padding-right:0">' +
        mine.map(function (idea, i) { return card(idea, true, i); }).join("") + "</div>"
      : '<p class="empty">No saved ideas yet — your first one goes above.</p>';
    Array.prototype.forEach.call(document.querySelectorAll("[data-delete]"), function (btn) {
      btn.addEventListener("click", function () {
        var all = load();
        all.splice(Number(btn.getAttribute("data-delete")), 1);
        window.localStorage.setItem(KEY, JSON.stringify(all));
        renderMine();
      });
    });
  }
  $("ideaForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var all = load();
    all.unshift({
      title: $("ideaTitle").value.trim(),
      category: $("ideaCategory").value,
      pitch: $("ideaPitch").value.trim()
    });
    window.localStorage.setItem(KEY, JSON.stringify(all));
    e.target.reset();
    renderMine();
  });
  renderMine();
})();
