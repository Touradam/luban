/* ============================================================
   LU BAN - main.js
   Namespace, utilities, icons, modal and toast systems
   ============================================================ */
window.LuBan = window.LuBan || {};

(function () {
  "use strict";

  /* ---------- DOM helpers ---------- */
  LuBan.el = function (sel, root) { return (root || document).querySelector(sel); };
  LuBan.els = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  LuBan.debounce = function (fn, wait) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  };

  LuBan.formatMoney = function (n, decimals) {
    var d = (typeof decimals === "number") ? decimals : 0;
    return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  };

  LuBan.escapeHtml = function (str) {
    return String(str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  };

  LuBan.initials = function (name) {
    return String(name).split(/\s+/).map(function (p) { return p.charAt(0); }).join("").slice(0, 2).toUpperCase();
  };

  /* ---------- Icons ---------- */
  LuBan.refreshIcons = function (root) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons({ attrs: {}, nameAttr: "data-lucide" });
    }
  };

  /* ---------- Toast ---------- */
  LuBan.toast = function (message, opts) {
    opts = opts || {};
    var root = LuBan.el("#toast-root");
    if (!root) return;
    var toast = document.createElement("div");
    toast.className = "toast" + (opts.variant ? " " + opts.variant : "");
    toast.innerHTML = '<i data-lucide="' + (opts.icon || "check-circle-2") + '"></i><span>' + message + "</span>";
    root.appendChild(toast);
    LuBan.refreshIcons(toast);
    requestAnimationFrame(function () { toast.classList.add("show"); });
    setTimeout(function () {
      toast.classList.remove("show");
      setTimeout(function () { toast.remove(); }, 400);
    }, opts.duration || 3400);
  };

  /* ---------- Modal ---------- */
  var modalOverlay = null;

  LuBan.modal = {
    open: function (html, opts) {
      opts = opts || {};
      this.close(true);
      var root = LuBan.el("#modal-root");
      modalOverlay = document.createElement("div");
      modalOverlay.className = "modal-overlay";
      modalOverlay.innerHTML =
        '<div class="modal-card' + (opts.wide ? " wide" : "") + '" role="dialog" aria-modal="true">' +
          (opts.noClose ? "" : '<button class="modal-close" type="button" aria-label="Close dialog"><i data-lucide="x"></i></button>') +
          html +
        "</div>";
      root.appendChild(modalOverlay);
      LuBan.refreshIcons(modalOverlay);

      var closeBtn = LuBan.el(".modal-close", modalOverlay);
      if (closeBtn) closeBtn.addEventListener("click", function () { LuBan.modal.close(); });
      modalOverlay.addEventListener("mousedown", function (e) {
        if (e.target === modalOverlay) LuBan.modal.close();
      });

      requestAnimationFrame(function () { modalOverlay.classList.add("open"); });
      if (typeof opts.onOpen === "function") opts.onOpen(modalOverlay);
      return modalOverlay;
    },
    close: function (instant) {
      if (!modalOverlay) return;
      var ov = modalOverlay;
      modalOverlay = null;
      if (instant) { ov.remove(); return; }
      ov.classList.remove("open");
      setTimeout(function () { ov.remove(); }, 260);
    },
    isOpen: function () { return !!modalOverlay; }
  };

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && LuBan.modal.isOpen()) LuBan.modal.close();
  });

  /* ---------- Demo registry (lazy init per demo panel) ---------- */
  LuBan.demoInit = {};      // name -> init function, run once on first open
  LuBan.demoReady = {};     // name -> true once initialized
  LuBan.onDemoShow = {};    // name -> callback every time it is shown

  LuBan.runDemoInit = function (name) {
    if (!LuBan.demoReady[name] && typeof LuBan.demoInit[name] === "function") {
      try {
        LuBan.demoInit[name]();
        LuBan.demoReady[name] = true;
      } catch (err) {
        /* Leave unready so the next activation retries. */
        if (window.console && console.warn) console.warn("Demo init failed:", name, err);
      }
    }
    if (typeof LuBan.onDemoShow[name] === "function") {
      try { LuBan.onDemoShow[name](); } catch (err2) {
        if (window.console && console.warn) console.warn("Demo show failed:", name, err2);
      }
    }
  };

  /* ---------- Reveal on scroll (exploration mode) ---------- */
  function setupReveal() {
    if (!("IntersectionObserver" in window)) {
      LuBan.els(".reveal").forEach(function (n) { n.classList.add("in-view"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    LuBan.els(".reveal").forEach(function (n) { io.observe(n); });
  }

  LuBan.observeReveals = setupReveal;

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    LuBan.refreshIcons();
    setupReveal();
    initCoverCanvas();
    initEcoNodes();

    // "Begin the Presentation" jumps into presentation mode at the next section
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest("[data-mode-start]");
      if (!trigger) return;
      LuBan.setMode("presentation");
      LuBan.goToSection("problem");
    });
  });

  /* ---------- Cover particle field ---------- */
  function initCoverCanvas() {
    var canvas = document.getElementById("cover-canvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var particles = [];
    var running = false;
    var raf = null;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed(rect.width, rect.height);
      if (reduced) draw(rect.width, rect.height);
    }

    function seed(w, h) {
      var count = Math.round(Math.min(90, Math.max(36, (w * h) / 22000)));
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: 1 + Math.random() * 1.6,
          teal: Math.random() < 0.28
        });
      }
    }

    function draw(w, h) {
      ctx.clearRect(0, 0, w, h);
      var linkDist = 130;
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        for (var j = i + 1; j < particles.length; j++) {
          var q = particles[j];
          var dx = p.x - q.x, dy = p.y - q.y;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < linkDist) {
            var a = (1 - d / linkDist) * 0.16;
            ctx.strokeStyle = (p.teal || q.teal) ? "rgba(67,181,160," + a + ")" : "rgba(214,168,95," + a + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      for (var k = 0; k < particles.length; k++) {
        var n = particles[k];
        ctx.fillStyle = n.teal ? "rgba(67,181,160,0.75)" : "rgba(214,168,95,0.7)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function tick() {
      if (!running) return;
      var rect = canvas.getBoundingClientRect();
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = rect.width + 10; if (p.x > rect.width + 10) p.x = -10;
        if (p.y < -10) p.y = rect.height + 10; if (p.y > rect.height + 10) p.y = -10;
      }
      draw(rect.width, rect.height);
      raf = requestAnimationFrame(tick);
    }

    function setRunning(on) {
      if (reduced) return;
      if (on && !running) { running = true; raf = requestAnimationFrame(tick); }
      else if (!on && running) { running = false; cancelAnimationFrame(raf); }
    }

    resize();
    window.addEventListener("resize", LuBan.debounce(resize, 200));

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        setRunning(entries[0].isIntersecting);
      }, { threshold: 0.05 }).observe(canvas);
    } else {
      setRunning(true);
    }
  }

  /* ---------- Ecosystem hub nodes ---------- */
  function initEcoNodes() {
    LuBan.els(".eco-node").forEach(function (node) {
      node.addEventListener("click", function () {
        var key = node.dataset.ecoNode;
        LuBan.els(".eco-node").forEach(function (n) { n.classList.toggle("active", n === node); });
        var card = document.getElementById("eco-card-" + key);
        if (!card) return;
        if (LuBan.getMode() === "explore") {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        card.classList.add("eco-flash");
        setTimeout(function () { card.classList.remove("eco-flash"); }, 1800);
      });
    });
  }
})();
