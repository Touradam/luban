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
      LuBan.demoReady[name] = true;
      LuBan.demoInit[name]();
    }
    if (typeof LuBan.onDemoShow[name] === "function") LuBan.onDemoShow[name]();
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
  });
})();
