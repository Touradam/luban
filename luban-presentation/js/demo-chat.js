/* ============================================================
   LU BAN - demo-chat.js
   Demo A: Lu Ban AI assistant. Scripted consultation flow.
   All responses are predefined; no LLM connection.
   ============================================================ */
(function () {
  "use strict";

  var SCENARIO_IDEA = "I want to build a portable solar-powered water purification system for rural communities. It should be able to purify approximately 20 liters of water per hour and operate without grid electricity.";

  var QA_STEPS = [
    {
      key: "source",
      question: "First, what is the intended water source for the system?",
      chips: ["River or lake water", "Well water", "Municipal tap water", "Mixed or unknown sources"],
      ack: "Noted. The intake and pre-filtration stage will be designed around <strong>{a}</strong>."
    },
    {
      key: "contaminants",
      question: "Which contaminants should the system remove?",
      chips: ["Sediment and turbidity", "Bacteria and viruses", "Heavy metals", "All of the above"],
      ack: "Understood. Targeting <strong>{a}</strong> defines the filtration media and the disinfection stage."
    },
    {
      key: "battery",
      question: "Should the system include battery storage?",
      chips: ["Yes, for night operation", "No, daytime operation only", "Not sure, recommend for me"],
      ack: "Recorded: <strong>{a}</strong>. I will size the solar and storage architecture accordingly."
    },
    {
      key: "budget",
      question: "What is your target budget for a functional prototype?",
      chips: ["Under $2,000", "$2,000 - $5,000", "$5,000 - $10,000", "Flexible"],
      ack: "A prototype budget of <strong>{a}</strong> helps me calibrate component and process choices."
    },
    {
      key: "environment",
      question: "Finally, what is the intended operating environment?",
      chips: ["Hot and dusty, rural deployment", "Humid tropical", "Temperate outdoor", "Harsh, remote field conditions"],
      ack: "Operating environment: <strong>{a}</strong>. This drives enclosure sealing, UV resistance and thermal design."
    }
  ];

  var INTRO_MESSAGE =
    "Welcome to Lu Ban. I am your AI product development assistant.<br><br>" +
    "Describe the product you want to build in your own words. I will help you evaluate feasibility, plan the engineering, and connect you with experts and manufacturers.";

  var ARCHITECTURE_MESSAGE =
    "Interesting project. I can help you develop this product.<br><br>" +
    "Based on your initial description, I recommend exploring three possible architectures:" +
    "<ol class='msg-list'>" +
    "<li>Solar-powered UV purification.</li>" +
    "<li>Solar-powered filtration with an integrated DC pump.</li>" +
    "<li>Hybrid filtration and UV purification.</li>" +
    "</ol>" +
    "Before proceeding, I would like to understand a few technical requirements.";

  var DONE_MESSAGE =
    "Thank you, that gives me a complete picture.<br><br>" +
    "I have captured the key requirements for your <strong>portable solar water purification system</strong>. " +
    "I can now generate a structured feasibility assessment covering technical feasibility, required expertise, development time and an estimated prototype budget.";

  var state;

  function freshState() {
    return { phase: "start", step: 0, answers: {}, busy: false, seeded: false };
  }

  /* ---------- DOM helpers ---------- */
  function messagesEl() { return LuBan.el("#chat-messages"); }
  function suggestsEl() { return LuBan.el("#chat-suggests"); }

  function scrollDown() {
    var m = messagesEl();
    m.scrollTo({ top: m.scrollHeight, behavior: "smooth" });
  }

  function timeNow() {
    var d = new Date();
    var h = d.getHours(), m = d.getMinutes();
    return (h < 10 ? "0" + h : h) + ":" + (m < 10 ? "0" + m : m);
  }

  function addUserMsg(text) {
    var wrap = document.createElement("div");
    wrap.className = "msg user";
    wrap.innerHTML =
      '<div class="msg-body">' +
        '<div class="msg-bubble">' + LuBan.escapeHtml(text) + "</div>" +
        '<span class="msg-time">' + timeNow() + "</span>" +
      "</div>";
    messagesEl().appendChild(wrap);
    scrollDown();
  }

  function addSystemNote(text) {
    var wrap = document.createElement("div");
    wrap.className = "msg system";
    wrap.innerHTML = "<span>" + text + "</span>";
    messagesEl().appendChild(wrap);
    scrollDown();
  }

  function addBotMsg(html) {
    var wrap = document.createElement("div");
    wrap.className = "msg bot";
    wrap.innerHTML =
      '<span class="avatar sm" title="Lu Ban AI">LB</span>' +
      '<div class="msg-body">' +
        '<div class="msg-bubble">' + html + "</div>" +
        '<span class="msg-time">Lu Ban AI, ' + timeNow() + "</span>" +
      "</div>";
    messagesEl().appendChild(wrap);
    scrollDown();
  }

  function showTyping() {
    var wrap = document.createElement("div");
    wrap.className = "msg bot typing-row";
    wrap.innerHTML =
      '<span class="avatar sm">LB</span>' +
      '<div class="msg-body"><div class="msg-bubble typing"><span></span><span></span><span></span></div></div>';
    messagesEl().appendChild(wrap);
    scrollDown();
    return wrap;
  }

  function botSay(html, typingMs) {
    return new Promise(function (resolve) {
      var t = showTyping();
      setTimeout(function () {
        t.remove();
        addBotMsg(html);
        resolve();
      }, typingMs || 900);
    });
  }

  /* ---------- Suggestion chips ---------- */
  function setChips(chips) {
    var box = suggestsEl();
    box.innerHTML = "";
    chips.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = c.label;
      if (c.goto) b.dataset.goto = c.goto;
      if (c.action) b.dataset.action = c.action;
      if (!c.goto && !c.action) {
        b.addEventListener("click", function () { handleUserText(c.send || c.label); });
      } else if (c.action) {
        b.addEventListener("click", function () { handleAction(c.action); });
      }
      box.appendChild(b);
    });
  }

  function setIntroChips() {
    setChips([
      { label: "I have a product idea", send: SCENARIO_IDEA },
      { label: "What can Lu Ban build?", send: "What can Lu Ban build?" },
      { label: "How does pricing work?", send: "How does pricing work?" }
    ]);
  }

  /* ---------- Summary panel ---------- */
  function setField(key, value) {
    var dd = LuBan.el('[data-field="' + key + '"]');
    if (dd) {
      dd.textContent = value;
      dd.classList.add("filled");
    }
  }

  function updateProgress() {
    var n = Object.keys(state.answers).length;
    var badge = LuBan.el("#chat-progress-badge");
    var fill = LuBan.el("#chat-progress-fill");
    if (badge) badge.textContent = n + " / " + QA_STEPS.length;
    if (fill) fill.style.width = (n / QA_STEPS.length) * 100 + "%";
    if (n >= QA_STEPS.length) {
      LuBan.el("#chat-feas-cta").classList.remove("hidden");
    }
  }

  /* ---------- Flow logic ---------- */
  function handleAction(action) {
    if (action === "restart") {
      initChat(true);
    }
  }

  function handleUserText(text) {
    if (state.busy) return;
    addUserMsg(text);

    if (state.phase === "start") {
      respondInStart(text);
    } else if (state.phase === "qa") {
      answerCurrentStep(text);
    } else {
      state.busy = true;
      setChips([]);
      botSay("Understood. Your feasibility report is ready in the <strong>Feasibility</strong> tab, and the Design Studio can visualize the product concept whenever you are.", 800)
        .then(function () {
          state.busy = false;
          setDoneChips();
        });
    }
  }

  function respondInStart(text) {
    var lower = text.toLowerCase();
    state.busy = true;
    setChips([]);

    if (lower.indexOf("pricing") > -1 || lower.indexOf("cost") > -1 || lower.indexOf("price") > -1) {
      botSay("Lu Ban pricing depends on the pathway you choose:<br><br>" +
        "<ol class='msg-list'>" +
        "<li><strong>R&amp;D projects:</strong> an AI-scoped development fee plus expert time.</li>" +
        "<li><strong>Design Studio:</strong> a subscription with usage-based generation.</li>" +
        "<li><strong>Manufacturing:</strong> a transparent commission on production, with quotations before you commit.</li>" +
        "</ol>" +
        "Tell me about your product idea and I can estimate a prototype budget.", 1100)
        .then(function () { state.busy = false; setIntroChips(); });
      return;
    }
    if (lower.indexOf("what can") > -1 || lower.indexOf("build?") > -1) {
      botSay("Lu Ban supports a wide range of hardware categories:<br><br>" +
        '<div class="msg-tags"><span class="tag">Consumer devices</span><span class="tag">IoT sensors</span>' +
        '<span class="tag">Water and energy systems</span><span class="tag">Agricultural equipment</span>' +
        '<span class="tag">Medical accessories</span><span class="tag">Robotics</span></div>' +
        "Describe your idea and I will assess feasibility, engineering requirements and manufacturing options.", 1100)
        .then(function () { state.busy = false; setIntroChips(); });
      return;
    }

    // Treat anything else as the product idea
    state.phase = "idea";
    setField("product", "Portable water purifier");
    setField("capacity", "20 L/h target");
    setField("power", "Solar, off-grid");

    botSay(ARCHITECTURE_MESSAGE, 1400)
      .then(function () {
        state.phase = "qa";
        state.step = 0;
        return botSay(QA_STEPS[0].question, 700);
      })
      .then(function () {
        state.busy = false;
        setChips(QA_STEPS[0].chips.map(function (c) { return { label: c }; }));
      });
  }

  function answerCurrentStep(text) {
    var step = QA_STEPS[state.step];
    state.answers[step.key] = text;
    setField(step.key, text);
    updateProgress();
    state.busy = true;
    setChips([]);

    var ack = step.ack.replace("{a}", LuBan.escapeHtml(text));
    botSay(ack, 800).then(function () {
      state.step++;
      if (state.step < QA_STEPS.length) {
        return botSay(QA_STEPS[state.step].question, 650).then(function () {
          state.busy = false;
          setChips(QA_STEPS[state.step].chips.map(function (c) { return { label: c }; }));
        });
      }
      state.phase = "done";
      return botSay(DONE_MESSAGE, 1000).then(function () {
        state.busy = false;
        setDoneChips();
        LuBan.toast("Project context complete. Feasibility report unlocked.", { icon: "clipboard-check" });
      });
    });
  }

  function setDoneChips() {
    setChips([
      { label: "Generate Feasibility Report", goto: "platform:feasibility" },
      { label: "Restart consultation", action: "restart" }
    ]);
  }

  /* ---------- Attachment menu ---------- */
  function bindAttach() {
    var btn = LuBan.el("#chat-attach");
    var menu = LuBan.el("#attach-menu");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      menu.classList.toggle("open");
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".chat-attach-wrap")) menu.classList.remove("open");
    });
    LuBan.els("[data-attach]", menu).forEach(function (opt) {
      opt.addEventListener("click", function () {
        menu.classList.remove("open");
        var file = opt.dataset.attach;
        addUserMsg("Attached: " + file);
        addSystemNote("File received, synthetic upload, no data leaves this page.");
        if (!state.busy) {
          state.busy = true;
          botSay("Thank you. I have added <strong>" + LuBan.escapeHtml(file) + "</strong> to the project documents. I will reference it during the design phase.", 800)
            .then(function () { state.busy = false; });
        }
      });
    });
  }

  /* ---------- Sidebar decorations ---------- */
  function bindSidebar() {
    LuBan.el("#chat-new-project").addEventListener("click", function () {
      LuBan.toast("This demonstration follows the solar water purifier project.", { icon: "info", variant: "gold" });
    });
    LuBan.els(".chat-project").forEach(function (p) {
      p.addEventListener("click", function () {
        if (p.classList.contains("active")) return;
        LuBan.toast("This demo focuses on the Portable Solar Water Purification System.", { icon: "info", variant: "gold" });
      });
    });
    LuBan.els(".chat-nav-item").forEach(function (n, i) {
      n.addEventListener("click", function () {
        if (i === 0) return;
        LuBan.toast("Available in the full platform. This demo covers the consultation flow.", { icon: "info", variant: "gold" });
      });
    });
  }

  /* ---------- Init / reset ---------- */
  function initChat(restart) {
    state = freshState();
    messagesEl().innerHTML = "";
    LuBan.el("#chat-feas-cta").classList.add("hidden");
    LuBan.els("#chat-summary-list dd").forEach(function (dd) {
      dd.textContent = "Pending";
      dd.classList.remove("filled");
    });
    updateProgress();
    setChips([]);

    if (restart) addSystemNote("Consultation restarted.");
    state.busy = true;
    botSay(INTRO_MESSAGE, restart ? 500 : 900).then(function () {
      state.busy = false;
      setIntroChips();
    });
  }

  LuBan.demoInit.chat = function () {
    state = freshState();
    LuBan.el("#chat-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = LuBan.el("#chat-input");
      var text = input.value.trim();
      if (!text) return;
      input.value = "";
      handleUserText(text);
    });
    bindAttach();
    bindSidebar();
    initChat(false);
  };
})();
