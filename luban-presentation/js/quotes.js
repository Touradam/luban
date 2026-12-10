/* ============================================================
   LU BAN - quotes.js
   Demo G: manufacturing quotation comparison with a weighted
   scoring model (quality / lead time / cost). The best match
   is recommended, not the cheapest quote.
   ============================================================ */
(function () {
  "use strict";

  function el(sel, root) { return LuBan.el(sel, root); }

  function factoryById(id) {
    return LuBan.data.factories.find(function (f) { return f.id === id; });
  }

  function money(n) { return "$" + n.toLocaleString("en-US"); }

  /* ---------- Scoring ---------- */
  function scored() {
    var w = LuBan.data.quoteWeights;
    var totals = LuBan.data.quotes.map(function (q) { return q.prototypeCost + q.shipping; });
    var minCost = Math.min.apply(null, totals);
    var minLead = Math.min.apply(null, LuBan.data.quotes.map(function (q) { return q.leadTime; }));

    return LuBan.data.quotes.map(function (q, i) {
      var parts = {
        quality: (q.quality / 100) * w.quality,
        leadTime: (minLead / q.leadTime) * w.leadTime,
        cost: (minCost / totals[i]) * w.cost
      };
      return {
        quote: q,
        factory: factoryById(q.factoryId),
        total: totals[i],
        parts: parts,
        score: parts.quality + parts.leadTime + parts.cost
      };
    });
  }

  function bestOf(list) {
    var best = list[0];
    list.forEach(function (s) { if (s.score > best.score) best = s; });
    return best;
  }

  /* ---------- Weight chips ---------- */
  function renderWeights() {
    var w = LuBan.data.quoteWeights;
    var wrap = el("#quotes-weights");
    var chips = LuBan.els(".chip", wrap);
    var vals = [
      ["Quality", w.quality],
      ["Lead time", w.leadTime],
      ["Cost", w.cost]
    ];
    chips.forEach(function (chip, i) {
      if (vals[i]) chip.textContent = vals[i][0] + " " + Math.round(vals[i][1] * 100) + "%";
    });
  }

  /* ---------- Cards ---------- */
  function statRow(icon, label, value) {
    var row = document.createElement("div");
    row.className = "quote-stat";
    row.innerHTML = '<i data-lucide="' + icon + '"></i><span class="quote-stat-label"></span><strong></strong>';
    row.querySelector(".quote-stat-label").textContent = label;
    row.querySelector("strong").textContent = value;
    return row;
  }

  function buildCard(s, isBest) {
    var q = s.quote, f = s.factory;
    var card = document.createElement("article");
    card.className = "quote-card" + (isBest ? " best" : "");
    card.dataset.id = q.id;

    var head = document.createElement("div");
    head.className = "quote-head";
    var meta = document.createElement("div");
    meta.className = "quote-head-meta";
    var lab = document.createElement("p");
    lab.className = "quote-label";
    lab.textContent = q.label;
    var nm = document.createElement("p");
    nm.className = "quote-factory";
    nm.textContent = f ? f.name : q.factoryId;
    meta.appendChild(lab);
    meta.appendChild(nm);
    head.appendChild(meta);
    if (isBest) {
      var badge = document.createElement("span");
      badge.className = "badge badge-teal quote-best";
      badge.innerHTML = '<i data-lucide="award"></i>Recommended';
      head.appendChild(badge);
    }

    var price = document.createElement("div");
    price.className = "quote-price";
    price.innerHTML = "<strong></strong><span>prototype total, incl. " + money(q.shipping) + " shipping</span>";
    price.querySelector("strong").textContent = money(s.total);

    var stats = document.createElement("div");
    stats.className = "quote-stats";
    stats.appendChild(statRow("clock", "Lead time", q.leadTime + " days"));
    stats.appendChild(statRow("package", "Minimum order", q.moq + " units"));
    stats.appendChild(statRow("shield-check", "Quality score", q.quality + " / 100"));

    var score = document.createElement("div");
    score.className = "quote-score";
    var scoreHead = document.createElement("div");
    scoreHead.className = "quote-score-head";
    scoreHead.innerHTML = "<span>Weighted score</span><strong>" + Math.round(s.score * 1000) / 10 + "</strong>";
    var meter = document.createElement("div");
    meter.className = "meter" + (isBest ? " teal" : "");
    var bar = document.createElement("span");
    bar.style.width = "0%";
    meter.appendChild(bar);
    score.appendChild(scoreHead);
    score.appendChild(meter);
    setTimeout(function () { bar.style.width = Math.round(s.score * 100) + "%"; }, 120);

    var brk = document.createElement("div");
    brk.className = "quote-breakdown";
    var w = LuBan.data.quoteWeights;
    [
      ["Quality", q.quality + "/100 x " + w.quality, s.parts.quality],
      ["Lead time", "best/" + q.leadTime + "d x " + w.leadTime, s.parts.leadTime],
      ["Cost", "best/" + money(s.total) + " x " + w.cost, s.parts.cost]
    ].forEach(function (r) {
      var row = document.createElement("div");
      row.className = "quote-brk-row";
      row.innerHTML = "<span></span><em></em><strong></strong>";
      row.querySelector("span").textContent = r[0];
      row.querySelector("em").textContent = r[1];
      row.querySelector("strong").textContent = (Math.round(r[2] * 1000) / 1000).toFixed(3);
      brk.appendChild(row);
    });

    var notes = document.createElement("p");
    notes.className = "quote-notes";
    notes.textContent = q.notes;

    var foot = document.createElement("div");
    foot.className = "quote-foot";
    var view = document.createElement("button");
    view.type = "button";
    view.className = "btn btn-ghost btn-sm";
    view.innerHTML = '<i data-lucide="factory"></i>View factory';
    view.addEventListener("click", function () {
      LuBan.showDemo("manufacturers");
      LuBan.openFactoryProfile(q.factoryId);
    });
    var pick = document.createElement("button");
    pick.type = "button";
    pick.className = "btn btn-primary btn-sm quote-select";
    pick.innerHTML = '<i data-lucide="check"></i>Select';
    pick.addEventListener("click", function () { select(q, f); });
    foot.appendChild(view);
    foot.appendChild(pick);

    card.appendChild(head);
    card.appendChild(price);
    card.appendChild(stats);
    card.appendChild(score);
    card.appendChild(brk);
    card.appendChild(notes);
    card.appendChild(foot);
    return card;
  }

  function renderCards() {
    var list = scored();
    var best = bestOf(list);
    var grid = el("#quotes-grid");
    grid.innerHTML = "";
    list.forEach(function (s) {
      grid.appendChild(buildCard(s, s === best));
    });
    syncSelection();
    LuBan.refreshIcons(grid);
  }

  /* ---------- Table ---------- */
  function renderTable() {
    var list = scored();
    var best = bestOf(list);
    var tbody = el("#quotes-tbody");
    tbody.innerHTML = "";
    list.forEach(function (s) {
      var q = s.quote, f = s.factory;
      var tr = document.createElement("tr");
      if (s === best) tr.className = "quote-best-row";
      var cells = [
        { text: q.label + " - " + (f ? f.name : ""), cls: "" },
        { text: money(q.prototypeCost), cls: "bom-num" },
        { text: money(q.shipping), cls: "bom-num" },
        { text: money(s.total), cls: "bom-num" },
        { text: q.leadTime + " d", cls: "bom-num" },
        { text: q.moq, cls: "bom-num" },
        { text: q.quality, cls: "bom-num" }
      ];
      cells.forEach(function (c) {
        var td = document.createElement("td");
        td.className = c.cls;
        td.textContent = c.text;
        tr.appendChild(td);
      });
      var tdScore = document.createElement("td");
      tdScore.className = "bom-num quote-score-cell";
      tdScore.textContent = Math.round(s.score * 1000) / 10;
      if (s === best) {
        var b = document.createElement("span");
        b.className = "badge badge-teal";
        b.innerHTML = '<i data-lucide="award"></i>';
        tdScore.appendChild(b);
      }
      tr.appendChild(tdScore);
      tbody.appendChild(tr);
    });
    LuBan.refreshIcons(tbody);
  }

  /* ---------- Selection ---------- */
  function select(q, f) {
    LuBan.state.manufacturer = q.factoryId;
    syncSelection();
    LuBan.toast((f ? f.name : q.label) + " selected for production. The dashboard now tracks this partner.", { icon: "check" });
  }

  function syncSelection() {
    var sel = LuBan.state.manufacturer;
    LuBan.els(".quote-card").forEach(function (card) {
      var q = LuBan.data.quotes.find(function (x) { return x.id === card.dataset.id; });
      var isSel = q && q.factoryId === sel;
      card.classList.toggle("selected", isSel);
      var btn = LuBan.el(".quote-select", card);
      if (btn) {
        btn.disabled = isSel;
        btn.innerHTML = isSel ? '<i data-lucide="check-circle-2"></i>Selected' : '<i data-lucide="check"></i>Select';
      }
    });
    LuBan.refreshIcons();
  }

  /* ---------- Lazy init + re-sync on every show ---------- */
  LuBan.demoInit.quotes = function () {
    renderWeights();
    renderCards();
    renderTable();
    LuBan.refreshIcons();
  };

  LuBan.onDemoShow.quotes = function () {
    if (el("#quotes-grid").children.length) syncSelection();
  };
})();
