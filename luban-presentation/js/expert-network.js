/* ============================================================
   LU BAN - expert-network.js
   Demo D: expert discovery, filtering, profiles and assignment.
   All profiles are fictional (LuBan.data.experts).
   ============================================================ */
(function () {
  "use strict";

  var FILTERS = [
    { label: "All", value: "" },
    { label: "Mechanical", value: "Mechanical Engineering" },
    { label: "Electrical", value: "Electrical Engineering" },
    { label: "Water", value: "Water Treatment Engineering" },
    { label: "Embedded", value: "Embedded Systems" },
    { label: "Design", value: "Industrial Design" },
    { label: "Manufacturing", value: "Manufacturing Engineering" },
    { label: "Materials", value: "Materials Science" },
    { label: "Systems", value: "Systems Engineering" }
  ];

  var view = { query: "", specialty: "", availability: "" };

  function el(sel, root) { return LuBan.el(sel, root); }

  function initials(name) {
    return name.replace(/^Dr\.\s*/, "").split(/\s+/)
      .map(function (p) { return p.charAt(0); })
      .slice(0, 2).join("").toUpperCase();
  }

  function expertById(id) {
    return LuBan.data.experts.find(function (e) { return e.id === id; });
  }

  function inTeam(id) {
    return LuBan.state.team.indexOf(id) > -1;
  }

  /* ---------- Team strip ---------- */
  function renderTeam() {
    var list = el("#experts-team-list");
    var count = el("#experts-team-count");
    list.innerHTML = "";
    LuBan.state.team.forEach(function (id) {
      var exp = expertById(id);
      if (!exp) return;
      var chip = document.createElement("span");
      chip.className = "experts-team-chip";
      chip.title = exp.name + ", " + exp.specialty;
      var av = document.createElement("span");
      av.className = "avatar sm teal";
      av.textContent = initials(exp.name);
      var nm = document.createElement("span");
      nm.textContent = exp.name;
      chip.appendChild(av);
      chip.appendChild(nm);
      list.appendChild(chip);
    });
    count.textContent = LuBan.state.team.length + " of 4 required specialists assigned";
  }

  /* ---------- Filter chips ---------- */
  function renderChips() {
    var wrap = el("#experts-chips");
    wrap.innerHTML = "";
    FILTERS.forEach(function (f) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip" + (view.specialty === f.value ? " active" : "");
      chip.textContent = f.label;
      chip.addEventListener("click", function () {
        view.specialty = f.value;
        renderChips();
        renderGrid();
      });
      wrap.appendChild(chip);
    });
  }

  /* ---------- Filtering ---------- */
  function matches(exp) {
    if (view.specialty && exp.specialty !== view.specialty) return false;
    if (view.availability && exp.availability !== view.availability) return false;
    if (view.query) {
      var hay = (exp.name + " " + exp.specialty + " " + exp.location + " " + exp.skills.join(" ")).toLowerCase();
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

  function buildCard(exp) {
    var card = document.createElement("article");
    card.className = "expert-card";

    var head = document.createElement("div");
    head.className = "expert-head";
    var av = document.createElement("span");
    av.className = "avatar teal";
    av.textContent = initials(exp.name);
    var meta = document.createElement("div");
    meta.className = "expert-head-meta";
    var nm = document.createElement("p");
    nm.className = "expert-name";
    nm.textContent = exp.name;
    var spec = document.createElement("p");
    spec.className = "expert-spec";
    spec.textContent = exp.specialty;
    meta.appendChild(nm);
    meta.appendChild(spec);
    var avail = document.createElement("span");
    avail.className = "badge " + (exp.availability === "Available" ? "badge-teal" : "badge-gold");
    avail.textContent = exp.availability;
    head.appendChild(av);
    head.appendChild(meta);
    head.appendChild(avail);

    var stats = document.createElement("div");
    stats.className = "expert-stats";
    stats.appendChild(stat("star", exp.rating + " (" + exp.reviews + ")"));
    stats.appendChild(stat("briefcase", exp.projects + " projects"));
    stats.appendChild(stat("award", exp.years + " yrs"));

    var loc = document.createElement("p");
    loc.className = "expert-loc";
    loc.innerHTML = '<i data-lucide="map-pin"></i>';
    loc.appendChild(document.createTextNode(exp.location));

    var skills = document.createElement("div");
    skills.className = "expert-skills";
    exp.skills.slice(0, 3).forEach(function (sk) {
      var tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = sk;
      skills.appendChild(tag);
    });

    var foot = document.createElement("div");
    foot.className = "expert-foot";
    var rate = document.createElement("span");
    rate.className = "expert-rate";
    rate.textContent = "$" + exp.rate + "/hr";
    var actions = document.createElement("div");
    actions.className = "expert-actions";

    var profileBtn = document.createElement("button");
    profileBtn.type = "button";
    profileBtn.className = "btn btn-ghost btn-sm";
    profileBtn.textContent = "Profile";
    profileBtn.addEventListener("click", function () { openProfile(exp); });

    var assignBtn = document.createElement("button");
    assignBtn.type = "button";
    syncAssignBtn(assignBtn, exp.id);
    assignBtn.addEventListener("click", function () { assign(exp); });

    actions.appendChild(profileBtn);
    actions.appendChild(assignBtn);
    foot.appendChild(rate);
    foot.appendChild(actions);

    card.appendChild(head);
    card.appendChild(stats);
    card.appendChild(loc);
    card.appendChild(skills);
    card.appendChild(foot);
    return card;
  }

  function syncAssignBtn(btn, id) {
    var assigned = inTeam(id);
    btn.className = "btn btn-sm " + (assigned ? "btn-teal" : "btn-primary");
    btn.disabled = assigned;
    btn.innerHTML = assigned
      ? '<i data-lucide="check"></i>Assigned'
      : '<i data-lucide="user-plus"></i>Assign';
  }

  function renderGrid() {
    var grid = el("#experts-grid");
    grid.innerHTML = "";
    var shown = 0;
    LuBan.data.experts.forEach(function (exp) {
      if (!matches(exp)) return;
      grid.appendChild(buildCard(exp));
      shown++;
    });
    el("#experts-empty").classList.toggle("hidden", shown > 0);
    LuBan.refreshIcons();
  }

  /* ---------- Assign flow ---------- */
  function assign(exp) {
    if (inTeam(exp.id)) return;
    LuBan.state.team.push(exp.id);
    LuBan.toast(exp.name + " assigned to the project team.", { icon: "user-plus" });
    renderTeam();
    renderGrid();
    if (LuBan.modal.isOpen()) LuBan.modal.close();
  }

  /* ---------- Profile modal ---------- */
  function openProfile(exp) {
    var html =
      '<div class="expert-modal">' +
        '<div class="expert-modal-head">' +
          '<span class="avatar lg teal">' + initials(exp.name) + '</span>' +
          '<div class="expert-modal-head-meta">' +
            '<p class="expert-modal-name"></p>' +
            '<p class="expert-modal-spec"></p>' +
            '<div class="expert-modal-badges">' +
              '<span class="badge ' + (exp.availability === "Available" ? "badge-teal" : "badge-gold") + '">' + exp.availability + '</span>' +
              '<span class="badge badge-muted"><i data-lucide="shield-check"></i>Verified expert</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="expert-modal-stats">' +
          '<div class="expert-mstat"><strong>' + exp.rating + '</strong><span>Rating</span></div>' +
          '<div class="expert-mstat"><strong>' + exp.reviews + '</strong><span>Reviews</span></div>' +
          '<div class="expert-mstat"><strong>' + exp.projects + '</strong><span>Projects</span></div>' +
          '<div class="expert-mstat"><strong>' + exp.years + ' yrs</strong><span>Experience</span></div>' +
        '</div>' +
        '<p class="expert-modal-bio"></p>' +
        '<div class="expert-modal-skills"></div>' +
        '<div class="expert-modal-meta">' +
          '<span><i data-lucide="map-pin"></i>' + exp.location + '</span>' +
          '<span><i data-lucide="wallet"></i>$' + exp.rate + ' per hour, synthetic rate</span>' +
        '</div>' +
        '<button class="btn btn-primary block" type="button" id="expert-modal-assign"></button>' +
      '</div>';

    LuBan.modal.open(html, {
      onOpen: function (overlay) {
        el(".expert-modal-name", overlay).textContent = exp.name;
        el(".expert-modal-spec", overlay).textContent = exp.specialty;
        el(".expert-modal-bio", overlay).textContent = exp.bio;
        var skills = el(".expert-modal-skills", overlay);
        exp.skills.forEach(function (sk) {
          var tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = sk;
          skills.appendChild(tag);
        });
        var btn = el("#expert-modal-assign", overlay);
        syncAssignBtn(btn, exp.id);
        btn.classList.add("block");
        btn.addEventListener("click", function () { assign(exp); });
        LuBan.refreshIcons(overlay);
      }
    });
  }

  /* ---------- Lazy init ---------- */
  LuBan.demoInit.experts = function () {
    renderTeam();
    renderChips();
    renderGrid();

    el("#experts-search").addEventListener("input", function (e) {
      view.query = e.target.value.trim().toLowerCase();
      renderGrid();
    });
    el("#experts-avail").addEventListener("change", function (e) {
      view.availability = e.target.value;
      renderGrid();
    });

    LuBan.refreshIcons();
  };

  /* Keep the team strip in sync when returning from other demos */
  LuBan.onDemoShow.experts = function () {
    if (!LuBan.demoReady.experts) return;
    renderTeam();
    renderGrid();
  };
})();
