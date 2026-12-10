/* ============================================================
   LU BAN - feasibility.js
   Demo B: AI feasibility assessment dashboard.
   All content rendered from LuBan.data.feasibility (synthetic).
   ============================================================ */
(function () {
  "use strict";

  function el(sel, root) { return LuBan.el(sel, root); }

  function expertById(id) {
    return (LuBan.data.experts || []).find(function (e) { return e.id === id; });
  }

  function initials(name) {
    return name.replace(/^Dr\.\s*/, "").split(/\s+/)
      .map(function (p) { return p.charAt(0); })
      .slice(0, 2).join("").toUpperCase();
  }

  /* ---------- Overview stat cards ---------- */
  function buildOverview() {
    var wrap = el("#feas-overview");
    wrap.innerHTML = "";
    LuBan.data.feasibility.overview.forEach(function (item) {
      var card = document.createElement("div");
      card.className = "feas-stat tone-" + item.tone;
      var label = document.createElement("p");
      label.className = "feas-stat-label";
      label.textContent = item.label;
      var value = document.createElement("p");
      value.className = "feas-stat-value";
      value.textContent = item.value;
      card.appendChild(label);
      card.appendChild(value);
      wrap.appendChild(card);
    });
  }

  /* ---------- Animated score meters ---------- */
  function buildScores() {
    var wrap = el("#feas-scores");
    wrap.innerHTML = "";
    LuBan.data.feasibility.scores.forEach(function (s) {
      var row = document.createElement("div");
      row.className = "feas-score";
      var head = document.createElement("div");
      head.className = "meter-label";
      var label = document.createElement("span");
      label.textContent = s.label;
      var pct = document.createElement("span");
      pct.className = "feas-score-pct";
      pct.textContent = s.pct + "%";
      head.appendChild(label);
      head.appendChild(pct);
      var meter = document.createElement("div");
      meter.className = "meter" + (s.tone === "teal" ? " teal" : "");
      meter.appendChild(document.createElement("span"));
      row.appendChild(head);
      row.appendChild(meter);
      wrap.appendChild(row);
    });
    /* Animate after first paint */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        LuBan.els(".feas-score", wrap).forEach(function (row, i) {
          row.querySelector(".meter > span").style.width =
            LuBan.data.feasibility.scores[i].pct + "%";
        });
      });
    });
  }

  /* ---------- Specialist cards ---------- */
  function buildSpecialists() {
    var wrap = el("#feas-specialists");
    wrap.innerHTML = "";
    LuBan.data.feasibility.specialists.forEach(function (sp) {
      var exp = expertById(sp.matched);
      var card = document.createElement("button");
      card.type = "button";
      card.className = "feas-spec";
      card.setAttribute("data-goto", "platform:experts");
      card.setAttribute("aria-label", "Open expert network for " + sp.role);

      var avatar = document.createElement("span");
      avatar.className = "avatar sm teal";
      avatar.textContent = exp ? initials(exp.name) : "LB";

      var meta = document.createElement("span");
      meta.className = "feas-spec-meta";
      var role = document.createElement("span");
      role.className = "feas-spec-role";
      role.textContent = sp.role;
      var focus = document.createElement("span");
      focus.className = "feas-spec-focus";
      focus.textContent = sp.focus;
      meta.appendChild(role);
      meta.appendChild(focus);

      var match = document.createElement("span");
      match.className = "badge " + (exp ? "badge-teal" : "badge-muted");
      match.textContent = exp ? exp.name : "To be matched";

      card.appendChild(avatar);
      card.appendChild(meta);
      card.appendChild(match);
      wrap.appendChild(card);
    });
  }

  /* ---------- Roadmap stepper ---------- */
  function buildRoadmap() {
    var wrap = el("#feas-roadmap");
    wrap.innerHTML = "";
    LuBan.data.feasibility.roadmap.forEach(function (step, i) {
      var node = document.createElement("div");
      node.className = "feas-step";
      var num = document.createElement("span");
      num.className = "feas-step-num";
      num.textContent = String(i + 1);
      var name = document.createElement("p");
      name.className = "feas-step-name";
      name.textContent = step.step;
      var desc = document.createElement("p");
      desc.className = "feas-step-desc";
      desc.textContent = step.desc;
      var weeks = document.createElement("span");
      weeks.className = "badge badge-muted";
      weeks.textContent = step.weeks;
      node.appendChild(num);
      node.appendChild(name);
      node.appendChild(desc);
      node.appendChild(weeks);
      wrap.appendChild(node);
    });
  }

  /* ---------- Radar chart (Chart.js, guarded) ---------- */
  function buildRadar() {
    var canvas = el("#feas-radar-canvas");
    var holder = canvas.parentElement;
    if (!window.Chart) {
      var fallback = document.createElement("p");
      fallback.className = "feas-radar-note";
      fallback.textContent = "Chart library unavailable.";
      holder.replaceWith(fallback);
      return;
    }
    Chart.defaults.color = "#A7B1BC";
    Chart.defaults.borderColor = "rgba(255, 255, 255, 0.08)";
    Chart.defaults.font.family = "'Inter', system-ui, sans-serif";

    var r = LuBan.data.feasibility.radar;
    new Chart(canvas.getContext("2d"), {
      type: "radar",
      data: {
        labels: r.labels,
        datasets: [{
          label: "Effort index",
          data: r.values,
          fill: true,
          backgroundColor: "rgba(67, 181, 160, 0.16)",
          borderColor: "#43B5A0",
          borderWidth: 2,
          pointBackgroundColor: "#D6A85F",
          pointBorderColor: "#0B0F14",
          pointRadius: 3.5,
          pointHoverRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#17212B",
            borderColor: "#293642",
            borderWidth: 1,
            titleColor: "#F4F5F6",
            bodyColor: "#A7B1BC",
            padding: 10,
            displayColors: false,
            callbacks: {
              label: function (c) { return "Effort index: " + c.parsed.r; }
            }
          }
        },
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: { display: false, stepSize: 25 },
            grid: { color: "rgba(255, 255, 255, 0.07)" },
            angleLines: { color: "rgba(255, 255, 255, 0.07)" },
            pointLabels: { color: "#A7B1BC", font: { size: 11 } }
          }
        }
      }
    });
  }

  /* ---------- Lazy init on first open ---------- */
  LuBan.demoInit.feasibility = function () {
    el("#feas-project-name").textContent = LuBan.data.project.name;
    buildOverview();
    buildScores();
    buildSpecialists();
    buildRoadmap();
    buildRadar();
    LuBan.refreshIcons();
  };
})();
