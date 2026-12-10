/* ============================================================
   LU BAN - navigation.js
   Dual-mode engine: presentation mode + exploration mode
   ============================================================ */
(function () {
  "use strict";

  var sections = [];
  var currentIndex = 0;
  var mode = "explore";
  var wheelLock = false;
  var hashGuard = false;
  var exploreObserver = null;

  /* ---------- Setup ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    sections = LuBan.els(".section");
    buildExploreNav();
    buildDotNav();
    buildToc();
    bindControls();
    bindDemoTabs();
    bindGotoButtons();
    bindHashChange();

    var start = parseHash();
    var saved = null;
    try { saved = localStorage.getItem("luban-mode"); } catch (e) { /* private mode */ }

    if (start.mode) {
      setMode(start.mode, true);
      if (start.sectionIndex >= 0) activateSection(start.sectionIndex, { silent: true });
    } else {
      setMode(saved === "explore" ? "explore" : "presentation", true);
      activateSection(0, { silent: true });
    }
    if (start.demo) LuBan.showDemo(start.demo);
    else LuBan.showDemo("chat", { silent: true }); // default tab, no navigation jump
    updateProgress();
  });

  /* ---------- Build navigation elements ---------- */
  function buildExploreNav() {
    var nav = LuBan.el("#explore-nav");
    nav.innerHTML = "";
    sections.forEach(function (sec, i) {
      var a = document.createElement("a");
      a.href = "#" + sec.id;
      a.textContent = sec.dataset.title;
      a.dataset.navIndex = i;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        if (mode === "presentation") { setMode("explore"); }
        scrollToSection(i);
      });
      nav.appendChild(a);
    });
  }

  function buildDotNav() {
    var nav = LuBan.el("#dot-nav");
    nav.innerHTML = "";
    sections.forEach(function (sec, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Go to " + sec.dataset.title);
      b.innerHTML = '<span class="dot-tip">' + sec.dataset.kicker + " / " + sec.dataset.title + "</span>";
      b.addEventListener("click", function () { goTo(i); });
      nav.appendChild(b);
    });
  }

  function buildToc() {
    var grid = LuBan.el("#toc-grid");
    grid.innerHTML = "";
    sections.forEach(function (sec, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "toc-item";
      b.innerHTML = '<span class="toc-num">SECTION ' + sec.dataset.kicker + "</span>" +
                    '<span class="toc-name">' + sec.dataset.title + "</span>";
      b.addEventListener("click", function () {
        closeToc();
        if (mode === "presentation") { goTo(i); }
        else { scrollToSection(i); }
      });
      grid.appendChild(b);
    });
  }

  /* ---------- Controls ---------- */
  function bindControls() {
    LuBan.el("#toc-toggle").addEventListener("click", openToc);
    LuBan.el("#toc-close").addEventListener("click", closeToc);
    LuBan.el("#toc-overlay").addEventListener("mousedown", function (e) {
      if (e.target === this) closeToc();
    });

    LuBan.el("#mode-toggle").addEventListener("click", function () {
      setMode(mode === "presentation" ? "explore" : "presentation");
    });

    LuBan.el("#fs-toggle").addEventListener("click", toggleFullscreen);
    document.addEventListener("fullscreenchange", updateFsIcon);

    document.addEventListener("keydown", onKeydown);
    window.addEventListener("wheel", onWheel, { passive: false });

    var touchY = null;
    window.addEventListener("touchstart", function (e) {
      if (e.touches.length === 1) touchY = e.touches[0].clientY;
    }, { passive: true });
    window.addEventListener("touchend", function (e) {
      if (touchY === null || mode !== "presentation" || overlayOpen()) return;
      var dy = touchY - e.changedTouches[0].clientY;
      if (Math.abs(dy) > 70) { if (dy > 0) next(); else prev(); }
      touchY = null;
    }, { passive: true });
  }

  function bindDemoTabs() {
    LuBan.els(".demo-tab").forEach(function (tab) {
      tab.addEventListener("click", function () { LuBan.showDemo(tab.dataset.demo); });
    });
  }

  function bindGotoButtons() {
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest("[data-goto]");
      if (!trigger) return;
      var val = trigger.dataset.goto;
      e.preventDefault();
      if (val.indexOf(":") > -1) {
        var parts = val.split(":");
        goToSection(parts[0], parts[1]);
      } else {
        goToSection(val);
      }
    });
  }

  function bindHashChange() {
    window.addEventListener("hashchange", function () {
      if (hashGuard) return;
      var start = parseHash();
      if (start.mode) setMode(start.mode, true);
      if (start.sectionIndex >= 0) {
        if (mode === "presentation") goTo(start.sectionIndex);
        else scrollToSection(start.sectionIndex);
      }
      if (start.demo) LuBan.showDemo(start.demo);
    });
  }

  /* ---------- Hash parsing ---------- */
  function parseHash() {
    var h = (location.hash || "").replace(/^#/, "");
    var res = { mode: null, sectionIndex: -1, demo: null };
    if (!h) return res;
    if (h.indexOf("s/") === 0) { res.mode = "presentation"; h = h.slice(2); }
    var parts = h.split("/");
    var idx = sections.findIndex(function (s) { return s.id === parts[0]; });
    if (idx > -1) {
      res.sectionIndex = idx;
      if (!res.mode) res.mode = "explore";
      if (parts[1]) res.demo = parts[1];
    }
    return res;
  }

  function writeHash() {
    var sec = sections[currentIndex];
    if (!sec) return;
    hashGuard = true;
    var h = mode === "presentation" ? "#s/" + sec.id : "#" + sec.id;
    if (history.replaceState) history.replaceState(null, "", h);
    else location.hash = h;
    setTimeout(function () { hashGuard = false; }, 60);
  }

  /* ---------- Mode management ---------- */
  function setMode(next, instant) {
    if (next === mode && !instant) return;
    var previousSection = sections[currentIndex] || sections[0];

    if (next === "explore" && mode === "presentation" && previousSection) {
      // remember where we are, then scroll there
      mode = "explore";
      applyMode();
      var idx = sections.indexOf(previousSection);
      requestAnimationFrame(function () { scrollToSection(idx, true); });
    } else {
      mode = next;
      applyMode();
      if (mode === "presentation" && previousSection) {
        var idx2 = sections.indexOf(previousSection);
        activateSection(idx2 < 0 ? 0 : idx2, { silent: true });
      }
    }
    try { localStorage.setItem("luban-mode", mode); } catch (e) { /* ignore */ }
    updateProgress();
    /* On initial load (instant) keep the incoming deep-link hash intact. */
    if (!instant) writeHash();
  }

  function applyMode() {
    document.body.classList.toggle("mode-presentation", mode === "presentation");
    document.body.classList.toggle("mode-explore", mode === "explore");
    var label = LuBan.el("#mode-toggle-label");
    var btn = LuBan.el("#mode-toggle");
    if (mode === "presentation") {
      label.textContent = "Explore";
      btn.classList.add("active");
      stopExploreObserver();
    } else {
      label.textContent = "Present";
      btn.classList.remove("active");
      startExploreObserver();
    }
    LuBan.refreshIcons();
  }

  LuBan.setMode = setMode;
  LuBan.getMode = function () { return mode; };

  /* ---------- Section activation ---------- */
  function activateSection(i, opts) {
    opts = opts || {};
    currentIndex = Math.max(0, Math.min(sections.length - 1, i));
    sections.forEach(function (sec, idx) {
      sec.classList.toggle("active", idx === currentIndex);
      if (mode === "presentation") {
        sec.setAttribute("aria-hidden", idx === currentIndex ? "false" : "true");
        if (idx !== currentIndex) sec.scrollTop = 0;
      } else {
        sec.removeAttribute("aria-hidden");
      }
    });
    LuBan.els("#dot-nav button").forEach(function (b, idx) {
      b.classList.toggle("active", idx === currentIndex);
    });
    LuBan.els("#explore-nav a").forEach(function (a, idx) {
      a.classList.toggle("active", idx === currentIndex);
    });
    LuBan.els(".toc-item").forEach(function (t, idx) {
      t.classList.toggle("active", idx === currentIndex);
    });
    if (!opts.silent) {
      updateProgress();
      writeHash();
      if (sections[currentIndex].id === "platform" && opts.demo) LuBan.showDemo(opts.demo);
    }
  }

  function goTo(i) {
    if (mode !== "presentation") { scrollToSection(i); return; }
    activateSection(i);
  }

  function next() { goTo(currentIndex + 1); }
  function prev() { goTo(currentIndex - 1); }

  function scrollToSection(i, instant) {
    i = Math.max(0, Math.min(sections.length - 1, i));
    var el = sections[i];
    if (!el) return;
    currentIndex = i;
    updateProgress();
    writeHash();
    if (instant) {
      var y = el.getBoundingClientRect().top + window.pageYOffset - 64;
      window.scrollTo(0, y);
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  /* ---------- Public section navigation ---------- */
  LuBan.goToSection = function (id, demo) {
    var idx = sections.findIndex(function (s) { return s.id === id; });
    if (idx < 0) return;
    if (demo) {
      LuBan.showDemo(demo);
      return;
    }
    if (mode === "presentation") goTo(idx);
    else scrollToSection(idx);
  };

  /* ---------- Demo tab switching ---------- */
  LuBan.showDemo = function (name, opts) {
    var silent = opts && opts.silent;
    var platformIdx = sections.findIndex(function (s) { return s.id === "platform"; });
    if (!silent && mode === "presentation" && currentIndex !== platformIdx) {
      activateSection(platformIdx, { silent: true });
      updateProgress();
      writeHash();
    } else if (!silent && mode === "explore" && platformIdx > -1) {
      var rect = sections[platformIdx].getBoundingClientRect();
      if (rect.top > window.innerHeight || rect.bottom < 0) scrollToSection(platformIdx);
    }
    LuBan.els(".demo-tab").forEach(function (t) {
      var active = t.dataset.demo === name;
      t.classList.toggle("active", active);
      t.setAttribute("aria-selected", active ? "true" : "false");
    });
    LuBan.els(".demo-panel").forEach(function (p) {
      p.classList.toggle("active", p.dataset.demoPanel === name);
    });
    LuBan.runDemoInit(name);
  };

  /* ---------- Explore-mode scroll observer ---------- */
  function startExploreObserver() {
    stopExploreObserver();
    if (!("IntersectionObserver" in window)) return;
    exploreObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var idx = sections.indexOf(entry.target);
          if (idx > -1 && idx !== currentIndex) {
            currentIndex = idx;
            LuBan.els("#explore-nav a").forEach(function (a, i2) { a.classList.toggle("active", i2 === idx); });
            updateProgress();
          }
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { exploreObserver.observe(s); });
  }
  function stopExploreObserver() {
    if (exploreObserver) { exploreObserver.disconnect(); exploreObserver = null; }
  }

  /* ---------- Keyboard ---------- */
  var lastKeyNav = 0;
  function navThrottled() {
    var now = Date.now();
    if (now - lastKeyNav < 220) return true;
    lastKeyNav = now;
    return false;
  }

  function onKeydown(e) {
    var t = e.target;
    var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);

    if (e.key === "Escape") {
      if (LuBan.modal.isOpen()) return; // modal handles itself
      closeToc();
      return;
    }
    if (typing) return;

    if (e.key === "f" || e.key === "F") { toggleFullscreen(); return; }

    if (mode !== "presentation") return;
    if (overlayOpen()) return;

    switch (e.key) {
      case "ArrowRight": case "ArrowDown": case "PageDown": case " ":
        e.preventDefault(); if (!navThrottled()) next(); break;
      case "ArrowLeft": case "ArrowUp": case "PageUp":
        e.preventDefault(); if (!navThrottled()) prev(); break;
      case "Home":
        e.preventDefault(); goTo(0); break;
      case "End":
        e.preventDefault(); goTo(sections.length - 1); break;
    }
  }

  /* ---------- Wheel (presentation mode, edge-aware) ---------- */
  function onWheel(e) {
    if (mode !== "presentation" || overlayOpen()) return;
    if (Math.abs(e.deltaY) < 14) return;

    var sec = sections[currentIndex];
    if (sec) {
      var canDown = sec.scrollTop + sec.clientHeight < sec.scrollHeight - 4;
      var canUp = sec.scrollTop > 4;
      if ((e.deltaY > 0 && canDown) || (e.deltaY < 0 && canUp)) return; // native scroll inside section
    }
    e.preventDefault();
    if (wheelLock) return;
    wheelLock = true;
    setTimeout(function () { wheelLock = false; }, 850);
    if (e.deltaY > 0) next(); else prev();
  }

  /* ---------- TOC ---------- */
  function openToc() {
    LuBan.el("#toc-overlay").classList.add("open");
    LuBan.el("#toc-overlay").setAttribute("aria-hidden", "false");
  }
  function closeToc() {
    LuBan.el("#toc-overlay").classList.remove("open");
    LuBan.el("#toc-overlay").setAttribute("aria-hidden", "true");
  }
  function overlayOpen() {
    return LuBan.modal.isOpen() || LuBan.el("#toc-overlay").classList.contains("open");
  }

  /* ---------- Fullscreen ---------- */
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
    }
  }
  function updateFsIcon() {
    var btn = LuBan.el("#fs-toggle");
    if (!btn) return;
    btn.innerHTML = '<i data-lucide="' + (document.fullscreenElement ? "minimize" : "maximize") + '"></i>';
    LuBan.refreshIcons();
  }

  /* ---------- Progress ---------- */
  function updateProgress() {
    var fill = LuBan.el("#progress-fill");
    if (fill && sections.length) {
      fill.style.width = (((currentIndex + 1) / sections.length) * 100).toFixed(1) + "%";
    }
  }
})();
