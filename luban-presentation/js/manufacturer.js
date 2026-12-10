/* ============================================================
   LU BAN - manufacturer.js
   Demo E: manufacturer discovery, filters, compare, map.
   All companies are fictional (LuBan.data.factories).
   ============================================================ */
(function () {
  "use strict";

  var CAP_SHORT = {
    "PCB Assembly": "PCB",
    "Electronics Manufacturing": "Electronics",
    "Injection Molding": "Molding",
    "CNC Machining": "CNC",
    "Mechanical Assembly": "Assembly",
    "Sheet Metal": "Sheet Metal",
    "Fluid Systems": "Fluid",
    "3D Printing": "3D Print",
    "Solar Integration": "Solar"
  };
  var MAX_COMPARE = 3;

  var view = { query: "", capability: "", region: "", compare: [] };

  function el(sel, root) { return LuBan.el(sel, root); }

  function factoryById(id) {
    return LuBan.data.factories.find(function (f) { return f.id === id; });
  }

  /* ---------- Filters ---------- */
  function capabilities() {
    var set = [];
    LuBan.data.factories.forEach(function (f) {
      f.capabilities.forEach(function (c) {
        if (set.indexOf(c) === -1) set.push(c);
      });
    });
    return set;
  }

  function renderChips() {
    var wrap = el("#factories-chips");
    wrap.innerHTML = "";
    [{ label: "All", value: "" }].concat(
      capabilities().map(function (c) { return { label: CAP_SHORT[c] || c, value: c }; })
    ).forEach(function (f) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (view.capability === f.value ? " active" : "");
      chip.textContent = f.label;
      chip.title = f.value || "All capabilities";
      chip.addEventListener("click", function () {
        view.capability = f.value;
        renderChips();
        renderList();
      });
      wrap.appendChild(chip);
    });
  }

  function renderRegionOptions() {
    var sel = el("#factories-region");
    var regions = [];
    LuBan.data.factories.forEach(function (f) {
      if (regions.indexOf(f.region) === -1) regions.push(f.region);
    });
    regions.sort().forEach(function (r) {
      var opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      sel.appendChild(opt);
    });
  }

  function matches(f) {
    if (view.capability && f.capabilities.indexOf(view.capability) === -1) return false;
    if (view.region && f.region !== view.region) return false;
    if (view.query) {
      var hay = (f.name + " " + f.city + " " + f.region + " " + f.capabilities.join(" ")).toLowerCase();
      if (hay.indexOf(view.query) === -1) return false;
    }
    return true;
  }

  /* ---------- Cards ---------- */
  function stat(icon, text) {
    var s = document.createElement("span");
    s.className = "expert-stat";
    s.innerHTML = '<i data-lucide="' + icon + '"></i>';
    s.appendChild(document.createTextNode(text));
    return s;
  }

  function buildCard(f) {
    var card = document.createElement("article");
    card.className = "factory-card";
    card.dataset.id = f.id;

    var head = document.createElement("div");
    head.className = "factory-head";
    var meta = document.createElement("div");
    meta.className = "factory-head-meta";
    var nm = document.createElement("p");
    nm.className = "factory-name";
    nm.textContent = f.name;
    var loc = document.createElement("p");
    loc.className = "expert-loc";
    loc.innerHTML = '<i data-lucide="map-pin"></i>';
    loc.appendChild(document.createTextNode(f.city + ", " + f.region));
    meta.appendChild(nm);
    meta.appendChild(loc);
    var quality = document.createElement("span");
    quality.className = "factory-quality";
    quality.innerHTML = "<strong></strong><span>Quality</span>";
    quality.querySelector("strong").textContent = f.quality;
    head.appendChild(meta);
    head.appendChild(quality);

    var caps = document.createElement("div");
    caps.className = "expert-skills";
    f.capabilities.forEach(function (c) {
      var tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = c;
      caps.appendChild(tag);
    });

    var stats = document.createElement("div");
    stats.className = "expert-stats";
    stats.appendChild(stat("package", "MOQ " + f.moq));
    stats.appendChild(stat("clock", f.leadTime + " day lead"));
    stats.appendChild(stat("users", f.employees + " staff"));

    var certs = document.createElement("div");
    certs.className = "factory-certs";
    f.certs.forEach(function (c) {
      var b = document.createElement("span");
      b.className = "badge badge-muted";
      b.innerHTML = '<i data-lucide="shield-check"></i>' + c;
      certs.appendChild(b);
    });

    var foot = document.createElement("div");
    foot.className = "expert-foot";
    var cmpLabel = document.createElement("label");
    cmpLabel.className = "factory-compare";
    var cmp = document.createElement("input");
    cmp.type = "checkbox";
    cmp.checked = view.compare.indexOf(f.id) > -1;
    cmp.addEventListener("change", function () { toggleCompare(f.id, cmp.checked); });
    cmpLabel.appendChild(cmp);
    cmpLabel.appendChild(document.createTextNode("Compare"));
    var profileBtn = document.createElement("button");
    profileBtn.type = "button";
    profileBtn.className = "btn btn-ghost btn-sm";
    profileBtn.textContent = "Profile";
    profileBtn.addEventListener("click", function () { openProfile(f); });
    foot.appendChild(cmpLabel);
    foot.appendChild(profileBtn);

    card.appendChild(head);
    card.appendChild(caps);
    card.appendChild(stats);
    card.appendChild(certs);
    card.appendChild(foot);

    card.addEventListener("mouseenter", function () { setDotActive(f.id, true); });
    card.addEventListener("mouseleave", function () { setDotActive(f.id, false); });
    return card;
  }

  function renderList() {
    var list = el("#factories-list");
    list.innerHTML = "";
    var shown = 0;
    LuBan.data.factories.forEach(function (f) {
      if (!matches(f)) return;
      list.appendChild(buildCard(f));
      shown++;
    });
    el("#factories-empty").classList.toggle("hidden", shown > 0);
    LuBan.refreshIcons();
  }

  /* ---------- Map ---------- */
  function renderMap() {
    var svg = el("#factory-map-svg");
    LuBan.els(".map-dot", svg).forEach(function (d) { d.remove(); });
    LuBan.data.factories.forEach(function (f) {
      var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("class", "map-dot");
      g.dataset.id = f.id;
      var halo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      halo.setAttribute("class", "map-dot-halo");
      halo.setAttribute("cx", f.map.x);
      halo.setAttribute("cy", f.map.y);
      halo.setAttribute("r", 4.5);
      var core = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      core.setAttribute("class", "map-dot-core");
      core.setAttribute("cx", f.map.x);
      core.setAttribute("cy", f.map.y);
      core.setAttribute("r", 2.1);
      var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("class", "map-dot-label");
      label.setAttribute("x", f.map.x);
      label.setAttribute("y", f.map.y - 6);
      label.textContent = f.city;
      g.appendChild(halo);
      g.appendChild(core);
      g.appendChild(label);
      g.addEventListener("click", function () { spotlight(f.id); });
      svg.appendChild(g);
    });
  }

  function setDotActive(id, on) {
    var dot = LuBan.el('.map-dot[data-id="' + id + '"]');
    if (dot) dot.classList.toggle("active", on);
  }

  function spotlight(id) {
    var card = LuBan.el('.factory-card[data-id="' + id + '"]');
    if (!card) {
      LuBan.toast("This partner is hidden by the current filters.", { icon: "info", variant: "gold" });
      return;
    }
    LuBan.els(".factory-card.spotlight").forEach(function (c) { c.classList.remove("spotlight"); });
    card.classList.add("spotlight");
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(function () { card.classList.remove("spotlight"); }, 2600);
  }

  /* ---------- Compare ---------- */
  function toggleCompare(id, on) {
    var idx = view.compare.indexOf(id);
    if (on && idx === -1) {
      if (view.compare.length >= MAX_COMPARE) {
        LuBan.toast("You can compare up to " + MAX_COMPARE + " manufacturers.", { icon: "info", variant: "gold" });
        renderList();
        return;
      }
      view.compare.push(id);
    } else if (!on && idx > -1) {
      view.compare.splice(idx, 1);
    }
    renderCompareBar();
  }

  function renderCompareBar() {
    var bar = el("#compare-bar");
    var n = view.compare.length;
    bar.classList.toggle("hidden", n === 0);
    el("#compare-count").textContent = n;
    var names = el("#compare-names");
    names.innerHTML = "";
    view.compare.forEach(function (id) {
      var f = factoryById(id);
      if (!f) return;
      var tag = document.createElement("span");
      tag.className = "compare-name";
      tag.textContent = f.city + " - " + (CAP_SHORT[f.capabilities[0]] || f.capabilities[0]);
      names.appendChild(tag);
    });
  }

  function openCompare() {
    if (view.compare.length < 2) {
      LuBan.toast("Select at least two manufacturers to compare.", { icon: "info", variant: "gold" });
      return;
    }
    var fs = view.compare.map(factoryById).filter(Boolean);
    var rows = [
      ["Quality score", function (f) { return f.quality + " / 100"; }],
      ["Lead time", function (f) { return f.leadTime + " days"; }],
      ["Minimum order", function (f) { return f.moq + " units"; }],
      ["Capabilities", function (f) { return f.capabilities.join(", "); }],
      ["Certifications", function (f) { return f.certs.join(", "); }],
      ["Employees", function (f) { return f.employees; }],
      ["Established", function (f) { return f.established; }]
    ];
    var html = '<div class="compare-modal"><p class="compare-modal-title">Manufacturer comparison</p>' +
      '<p class="compare-modal-sub">Synthetic data, illustrative only.</p><div class="compare-table-wrap"><table class="compare-table"><thead><tr><th></th>';
    fs.forEach(function (f) { html += "<th></th>"; });
    html += "</tr></thead><tbody>";
    rows.forEach(function (row) {
      html += "<tr><td>" + row[0] + "</td>";
      fs.forEach(function (f) { html += "<td>" + row[1](f) + "</td>"; });
      html += "</tr>";
    });
    html += "</tbody></table></div></div>";

    LuBan.modal.open(html, {
      wide: true,
      onOpen: function (overlay) {
        LuBan.els(".compare-table thead th", overlay).forEach(function (th, i) {
          if (i === 0) return;
          th.textContent = fs[i - 1].name;
        });
      }
    });
  }

  /* ---------- Profile modal ---------- */
  function openProfile(f) {
    var html =
      '<div class="expert-modal">' +
        '<div class="expert-modal-head">' +
          '<span class="avatar lg slate"><i data-lucide="factory"></i></span>' +
          '<div class="expert-modal-head-meta">' +
            '<p class="expert-modal-name"></p>' +
            '<p class="expert-modal-spec"></p>' +
            '<div class="expert-modal-badges">' +
              '<span class="badge badge-teal"><i data-lucide="shield-check"></i>Verified partner</span>' +
              '<span class="badge badge-muted">Est. ' + f.established + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p class="expert-modal-bio"></p>' +
        '<div class="expert-modal-stats factory-modal-stats">' +
          '<div class="expert-mstat"><strong>' + f.quality + '</strong><span>Quality</span></div>' +
          '<div class="expert-mstat"><strong>' + f.leadTime + ' d</strong><span>Lead time</span></div>' +
          '<div class="expert-mstat"><strong>' + f.moq + '</strong><span>MOQ</span></div>' +
          '<div class="expert-mstat"><strong>' + f.employees + '</strong><span>Employees</span></div>' +
        '</div>' +
        '<div class="expert-modal-skills"></div>' +
        '<button class="btn btn-primary block" type="button" id="factory-rfq"><i data-lucide="send"></i>Request Quotation</button>' +
      '</div>';

    LuBan.modal.open(html, {
      onOpen: function (overlay) {
        el(".expert-modal-name", overlay).textContent = f.name;
        el(".expert-modal-spec", overlay).textContent = f.city + ", " + f.region + ", China";
        el(".expert-modal-bio", overlay).textContent = f.about;
        var skills = el(".expert-modal-skills", overlay);
        f.capabilities.concat(f.certs).forEach(function (c) {
          var tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = c;
          skills.appendChild(tag);
        });
        el("#factory-rfq", overlay).addEventListener("click", function () {
          LuBan.modal.close();
          LuBan.toast("Quotation request sent to " + f.name + " - see the Quotations demo for sample responses.", { icon: "send" });
        });
        LuBan.refreshIcons(overlay);
      }
    });
  }

  /* ---------- Cross-demo API (used by quotations) ---------- */
  LuBan.openFactoryProfile = function (id) {
    var f = factoryById(id);
    if (f) openProfile(f);
  };

  /* ---------- Lazy init ---------- */
  LuBan.demoInit.manufacturers = function () {
    renderChips();
    renderRegionOptions();
    renderList();
    renderMap();

    el("#factories-search").addEventListener("input", function (e) {
      view.query = e.target.value.trim().toLowerCase();
      renderList();
    });
    el("#factories-region").addEventListener("change", function (e) {
      view.region = e.target.value;
      renderList();
    });
    el("#compare-open").addEventListener("click", openCompare);
    el("#compare-clear").addEventListener("click", function () {
      view.compare = [];
      renderCompareBar();
      renderList();
    });

    LuBan.refreshIcons();
  };
})();
