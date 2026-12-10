/* ============================================================
   LU BAN - dashboard.js
   Demo H: project dashboard. Progress ring, budget doughnut,
   weekly spend chart, stage stepper, team, manufacturing
   status, approvals and activity feed.
   Reads shared state: LuBan.state.team / .manufacturer.
   ============================================================ */
(function () {
  "use strict";

  var RING_C = 2 * Math.PI * 52; // r = 52
  var approved = {};             // approval id -> true
  var prepended = [];            // activity items added this session

  function el(sel, root) { return LuBan.el(sel, root); }
  function money(n) { return "$" + n.toLocaleString("en-US"); }

  function expertById(id) {
    return LuBan.data.experts.find(function (e) { return e.id === id; });
  }

  function factoryById(id) {
    return LuBan.data.factories.find(function (f) { return f.id === id; });
  }

  function quoteFor(factoryId) {
    return LuBan.data.quotes.find(function (q) { return q.factoryId === factoryId; });
  }

  function initials(name) {
    var clean = name.replace(/^Dr\.\s*/, "");
    var parts = clean.split(/\s+/);
    return ((parts[0] || "")[0] || "") + ((parts[1] || "")[0] || "");
  }

  /* ---------- Progress ring ---------- */
  function renderRing() {
    var p = LuBan.data.project;
    var fill = el("#ring-fill");
    fill.style.strokeDasharray = RING_C.toFixed(1);
    fill.style.strokeDashoffset = RING_C.toFixed(1);
    el("#dash-week").textContent = "Week " + p.currentWeek + " of " + p.timelineWeeks;
    el("#dash-stage-badge").textContent = p.stage;
    var val = el("#ring-value");
    // animate both offset and the percentage counter
    requestAnimationFrame(function () {
      setTimeout(function () {
        fill.style.strokeDashoffset = (RING_C * (1 - p.progress / 100)).toFixed(1);
      }, 150);
    });
    var t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / 900);
      val.textContent = Math.round(p.progress * k) + "%";
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Stage stepper ---------- */
  function renderStages() {
    var d = LuBan.data.dashboard;
    var wrap = el("#dash-stages");
    wrap.innerHTML = "";
    d.stages.forEach(function (name, i) {
      var st = document.createElement("div");
      st.className = "dash-stage" + (i < d.stageIndex ? " done" : i === d.stageIndex ? " current" : "");
      var dot = document.createElement("span");
      dot.className = "dash-stage-dot";
      dot.innerHTML = i < d.stageIndex ? '<i data-lucide="check"></i>' : "<b></b>";
      var lab = document.createElement("span");
      lab.className = "dash-stage-label";
      lab.textContent = name;
      st.appendChild(dot);
      st.appendChild(lab);
      wrap.appendChild(st);
    });
  }

  /* ---------- Team (shared state) ---------- */
  function renderTeam() {
    var wrap = el("#dash-team");
    wrap.innerHTML = "";
    var team = LuBan.state.team.map(expertById).filter(Boolean);
    team.forEach(function (e, i) {
      var row = document.createElement("div");
      row.className = "dash-team-row";
      var av = document.createElement("span");
      av.className = "avatar sm" + (i % 2 ? " teal" : "");
      av.textContent = initials(e.name).toUpperCase();
      var meta = document.createElement("div");
      meta.className = "dash-team-meta";
      var nm = document.createElement("p");
      nm.className = "dash-team-name";
      nm.textContent = e.name;
      var sp = document.createElement("p");
      sp.className = "dash-team-spec";
      sp.textContent = e.specialty;
      meta.appendChild(nm);
      meta.appendChild(sp);
      var badge = document.createElement("span");
      badge.className = "badge badge-teal";
      badge.textContent = "Active";
      row.appendChild(av);
      row.appendChild(meta);
      row.appendChild(badge);
      wrap.appendChild(row);
    });
    if (!team.length) {
      var none = document.createElement("p");
      none.className = "dash-empty-note";
      none.textContent = "No specialists assigned yet.";
      wrap.appendChild(none);
    }
    el("#dash-team-count").textContent = team.length + " of 4";
  }

  /* ---------- Manufacturing (shared state) ---------- */
  function renderManufacturing() {
    var wrap = el("#dash-mfr");
    wrap.innerHTML = "";
    var id = LuBan.state.manufacturer;
    if (!id) {
      var empty = document.createElement("div");
      empty.className = "dash-mfr-empty";
      empty.innerHTML =
        '<i data-lucide="factory"></i>' +
        "<p>No production partner selected yet. Compare quotations to choose one.</p>";
      var go = document.createElement("button");
      go.type = "button";
      go.className = "btn btn-primary btn-sm";
      go.innerHTML = '<i data-lucide="scale"></i>Review quotations';
      go.addEventListener("click", function () { LuBan.showDemo("quotes"); });
      empty.appendChild(go);
      wrap.appendChild(empty);
    } else {
      var f = factoryById(id);
      var q = quoteFor(id);
      var box = document.createElement("div");
      box.className = "dash-mfr-active";
      var head = document.createElement("div");
      head.className = "dash-mfr-head";
      var nm = document.createElement("p");
      nm.className = "dash-mfr-name";
      nm.textContent = f ? f.name : id;
      var badge = document.createElement("span");
      badge.className = "badge badge-gold";
      badge.textContent = "Pre-production";
      head.appendChild(nm);
      head.appendChild(badge);
      box.appendChild(head);
      if (q) {
        var stats = document.createElement("div");
        stats.className = "dash-mfr-stats";
        [
          ["Prototype", money(q.prototypeCost + q.shipping)],
          ["Lead time", q.leadTime + " days"],
          ["Quality", q.quality + "/100"]
        ].forEach(function (r) {
          var s = document.createElement("div");
          s.className = "dash-mfr-stat";
          s.innerHTML = "<strong></strong><span></span>";
          s.querySelector("strong").textContent = r[1];
          s.querySelector("span").textContent = r[0];
          stats.appendChild(s);
        });
        box.appendChild(stats);
      }
      var view = document.createElement("button");
      view.type = "button";
      view.className = "btn btn-ghost btn-sm dash-link";
      view.innerHTML = '<i data-lucide="factory"></i>View factory profile';
      view.addEventListener("click", function () {
        LuBan.showDemo("manufacturers");
        LuBan.openFactoryProfile(id);
      });
      box.appendChild(view);
      wrap.appendChild(box);
    }
    LuBan.refreshIcons(wrap);
  }

  /* ---------- Approvals ---------- */
  function renderApprovals() {
    var wrap = el("#dash-approvals");
    wrap.innerHTML = "";
    var pending = 0;
    LuBan.data.dashboard.approvals.forEach(function (a) {
      var isDone = !!approved[a.id];
      if (!isDone) pending++;
      var row = document.createElement("div");
      row.className = "dash-approval" + (isDone ? " approved" : "");
      var meta = document.createElement("div");
      meta.className = "dash-approval-meta";
      var t = document.createElement("p");
      t.className = "dash-approval-title";
      t.textContent = a.title;
      var s = document.createElement("p");
      s.className = "dash-approval-sub";
      s.textContent = a.from + " - " + a.due;
      meta.appendChild(t);
      meta.appendChild(s);
      row.appendChild(meta);
      var btn = document.createElement("button");
      btn.type = "button";
      if (isDone) {
        btn.className = "btn btn-teal btn-sm";
        btn.disabled = true;
        btn.innerHTML = '<i data-lucide="check-circle-2"></i>Approved';
      } else {
        btn.className = "btn btn-outline btn-sm";
        btn.innerHTML = '<i data-lucide="check"></i>Approve';
        btn.addEventListener("click", function () { approve(a); });
      }
      row.appendChild(btn);
      wrap.appendChild(row);
    });
    el("#dash-appr-count").textContent = pending + " open";
    LuBan.refreshIcons(wrap);
  }

  function approve(a) {
    approved[a.id] = true;
    renderApprovals();
    prependActivity({ icon: "stamp", text: "You approved: " + a.title, time: "Just now" });
    LuBan.toast("Approval recorded: " + a.title, { icon: "stamp" });
  }

  /* ---------- Activity ---------- */
  function renderActivity() {
    var wrap = el("#dash-activity");
    wrap.innerHTML = "";
    prepended.concat(LuBan.data.dashboard.activity).forEach(function (a) {
      var row = document.createElement("div");
      row.className = "dash-activity-row";
      var ic = document.createElement("span");
      ic.className = "dash-activity-icon";
      ic.innerHTML = '<i data-lucide="' + a.icon + '"></i>';
      var tx = document.createElement("p");
      tx.className = "dash-activity-text";
      tx.textContent = a.text;
      var tm = document.createElement("span");
      tm.className = "dash-activity-time";
      tm.textContent = a.time;
      row.appendChild(ic);
      row.appendChild(tx);
      row.appendChild(tm);
      wrap.appendChild(row);
    });
    LuBan.refreshIcons(wrap);
  }

  function prependActivity(a) {
    prepended.unshift(a);
    renderActivity();
  }

  /* ---------- Charts (Chart.js, guarded) ---------- */
  function buildCharts() {
    var p = LuBan.data.project;
    var legend = el("#donut-legend");
    var rows = [
      ["Spent", p.spent, "#D6A85F"],
      ["Committed", p.committed, "#43B5A0"],
      ["Remaining", p.budget - p.spent - p.committed, "#3A4A5A"]
    ];

    el("#dash-budget").textContent = money(p.budget);
    var spendTotal = LuBan.data.dashboard.weeklySpend.reduce(function (a, b) { return a + b; }, 0);
    el("#dash-spend-total").textContent = LuBan.data.dashboard.weeklySpend.length + "-week total " + money(spendTotal);

    legend.innerHTML = "";
    rows.forEach(function (r) {
      var row = document.createElement("div");
      row.className = "donut-legend-row";
      row.innerHTML = '<span class="donut-swatch"></span><span class="donut-name"></span><strong></strong>';
      row.querySelector(".donut-swatch").style.background = r[2];
      row.querySelector(".donut-name").textContent = r[0];
      row.querySelector("strong").textContent = money(r[1]);
      legend.appendChild(row);
    });

    if (!window.Chart) {
      el("#dash-donut").closest(".donut-wrap").classList.add("chart-missing");
      el("#dash-spend").closest(".spend-wrap").classList.add("chart-missing");
      return;
    }
    Chart.defaults.color = "#A7B1BC";
    Chart.defaults.borderColor = "rgba(255, 255, 255, 0.08)";
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

    new Chart(el("#dash-donut").getContext("2d"), {
      type: "doughnut",
      data: {
        labels: rows.map(function (r) { return r[0]; }),
        datasets: [{
          data: rows.map(function (r) { return r[1]; }),
          backgroundColor: rows.map(function (r) { return r[2]; }),
          borderWidth: 0,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "72%",
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#17212B",
            borderColor: "#293642",
            borderWidth: 1,
            callbacks: {
              label: function (ctx) { return " " + ctx.label + ": " + money(ctx.parsed); }
            }
          }
        }
      }
    });

    new Chart(el("#dash-spend").getContext("2d"), {
      type: "line",
      data: {
        labels: LuBan.data.dashboard.weekLabels,
        datasets: [{
          data: LuBan.data.dashboard.weeklySpend,
          borderColor: "#D6A85F",
          borderWidth: 2,
          tension: 0.35,
          fill: true,
          backgroundColor: "rgba(214, 168, 95, 0.12)",
          pointBackgroundColor: "#E9C98D",
          pointBorderColor: "#0B0F14",
          pointRadius: 3.5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: {
              callback: function (v) { return "$" + v; }
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#17212B",
            borderColor: "#293642",
            borderWidth: 1,
            callbacks: {
              label: function (ctx) { return " Spend: " + money(ctx.parsed.y); }
            }
          }
        }
      }
    });
  }

  /* ---------- Lazy init + re-sync ---------- */
  LuBan.demoInit.dashboard = function () {
    renderRing();
    renderStages();
    renderTeam();
    renderManufacturing();
    renderApprovals();
    renderActivity();
    buildCharts();
    el("#dash-team-link").addEventListener("click", function () { LuBan.showDemo("experts"); });
    LuBan.refreshIcons();
  };

  LuBan.onDemoShow.dashboard = function () {
    if (!el("#dash-team")) return;
    renderTeam();
    renderManufacturing();
    LuBan.refreshIcons();
  };
})();
