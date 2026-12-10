/* ============================================================
   LU BAN - design-studio.js
   Demo C: AI-assisted 3D design studio (Three.js).
   A synthetic concept model of the portable solar water
   purification system, built entirely from primitives.
   ============================================================ */
(function () {
  "use strict";

  var BASE = { w: 220, d: 110, h: 150 }; /* overall dimensions, mm at scale 1 */
  var CAM_HOME = { theta: 0.72, phi: 1.08, radius: 6.4 };

  var MATERIALS = {
    aluminum: { color: 0xAEB6BF, metalness: 0.88, roughness: 0.34, label: "Aluminum enclosure" },
    abs: { color: 0x39434E, metalness: 0.08, roughness: 0.62, label: "ABS enclosure" }
  };

  var state = {
    scale: 1,
    material: "aluminum",
    exploded: false,
    explodeT: 0,
    visibility: { enclosure: true, solar: true, ports: true, door: true, screen: true, internals: false }
  };

  var T = null; /* three context */
  var parts = []; /* { key, obj, base:Vector3, dir:Vector3 } */

  function el(sel, root) { return LuBan.el(sel, root); }

  /* ---------- Small builders ---------- */
  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape();
    var x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function solarTexture() {
    var cv = document.createElement("canvas");
    cv.width = 512; cv.height = 256;
    var g = cv.getContext("2d");
    g.fillStyle = "#0D1826";
    g.fillRect(0, 0, 512, 256);
    var cols = 6, rows = 4, pad = 9;
    var cw = (512 - pad * (cols + 1)) / cols;
    var ch = (256 - pad * (rows + 1)) / rows;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = pad + c * (cw + pad);
        var y = pad + r * (ch + pad);
        var grad = g.createLinearGradient(x, y, x + cw, y + ch);
        grad.addColorStop(0, "#1D3E60");
        grad.addColorStop(1, "#13293F");
        g.fillStyle = grad;
        g.fillRect(x, y, cw, ch);
        g.strokeStyle = "rgba(126, 174, 222, 0.3)";
        g.lineWidth = 1.5;
        g.strokeRect(x + 0.75, y + 0.75, cw - 1.5, ch - 1.5);
        g.strokeStyle = "rgba(170, 208, 240, 0.4)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(x + cw * 0.34, y + 2); g.lineTo(x + cw * 0.34, y + ch - 2);
        g.moveTo(x + cw * 0.67, y + 2); g.lineTo(x + cw * 0.67, y + ch - 2);
        g.stroke();
      }
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    return tex;
  }

  function mesh(geo, mat, x, y, z) {
    var m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    return m;
  }

  function register(key, obj, dir) {
    parts.push({ key: key, obj: obj, base: obj.position.clone(), dir: dir });
    T.product.add(obj);
  }

  /* ---------- Build the purifier from primitives ---------- */
  function buildProduct() {
    var M = MATERIALS[state.material];
    var mats = {
      enclosure: new THREE.MeshStandardMaterial({ color: M.color, metalness: M.metalness, roughness: M.roughness }),
      door: new THREE.MeshStandardMaterial({ color: 0x9AA4AE, metalness: 0.8, roughness: 0.42 }),
      darkPlastic: new THREE.MeshStandardMaterial({ color: 0x232D36, metalness: 0.15, roughness: 0.7 }),
      solar: new THREE.MeshStandardMaterial({ map: solarTexture(), metalness: 0.35, roughness: 0.3 }),
      screen: new THREE.MeshStandardMaterial({ color: 0x0A1116, emissive: 0x43B5A0, emissiveIntensity: 0.55, metalness: 0.4, roughness: 0.35 }),
      uv: new THREE.MeshStandardMaterial({ color: 0xBFD8E8, transparent: true, opacity: 0.45, emissive: 0x7FD8C6, emissiveIntensity: 0.35, metalness: 0.1, roughness: 0.15 }),
      battery: new THREE.MeshStandardMaterial({ color: 0x2E5D43, metalness: 0.3, roughness: 0.55 }),
      filter: new THREE.MeshStandardMaterial({ color: 0xD8DDE2, metalness: 0.05, roughness: 0.8 }),
      pump: new THREE.MeshStandardMaterial({ color: 0x4A5B6B, metalness: 0.6, roughness: 0.45 })
    };
    T.mats = mats;

    /* Enclosure: rounded box via extrude (2.2w x 1.5h x 1.1d) */
    var encGeo = new THREE.ExtrudeGeometry(roundedRectShape(2.2, 1.5, 0.22), {
      depth: 1.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 14
    });
    encGeo.translate(0, 0, -0.52);
    var enclosure = mesh(encGeo, mats.enclosure, 0, 0.82, 0);
    register("enclosure", enclosure, new THREE.Vector3(0, 0, 0));

    /* Solar panel on top, slight tilt */
    var solar = new THREE.Group();
    var panel = mesh(new THREE.BoxGeometry(1.86, 0.05, 0.86), mats.solar, 0, 0, 0);
    var rail1 = mesh(new THREE.BoxGeometry(1.7, 0.06, 0.06), mats.darkPlastic, 0, -0.05, 0.3);
    var rail2 = mesh(new THREE.BoxGeometry(1.7, 0.06, 0.06), mats.darkPlastic, 0, -0.05, -0.3);
    solar.add(panel, rail1, rail2);
    solar.position.set(0, 1.66, 0);
    solar.rotation.z = -0.06;
    register("solar", solar, new THREE.Vector3(0, 1, 0));

    /* Inlet port (left) */
    var inlet = new THREE.Group();
    var inBody = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 20), mats.darkPlastic, 0, 0, 0);
    inBody.rotation.z = Math.PI / 2;
    var inRing = mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.07, 20), mats.darkPlastic, -0.13, 0, 0);
    inRing.rotation.z = Math.PI / 2;
    inlet.add(inBody, inRing);
    inlet.position.set(-1.18, 0.72, 0.1);
    register("ports", inlet, new THREE.Vector3(-1, 0, 0));

    /* Outlet port with tap (right) */
    var outlet = new THREE.Group();
    var outBody = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 20), mats.darkPlastic, 0, 0, 0);
    outBody.rotation.z = Math.PI / 2;
    var tap = mesh(new THREE.BoxGeometry(0.07, 0.16, 0.1), mats.darkPlastic, 0.14, 0.12, 0);
    var spout = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 16), mats.darkPlastic, 0.16, -0.1, 0);
    outlet.add(outBody, tap, spout);
    outlet.position.set(1.18, 0.58, 0.1);
    register("ports", outlet, new THREE.Vector3(1, 0, 0));

    /* Filter door (front) */
    var door = new THREE.Group();
    var doorPanel = mesh(new THREE.BoxGeometry(1.66, 1.06, 0.05), mats.door, 0, 0, 0);
    var handle = mesh(new THREE.BoxGeometry(0.3, 0.05, 0.05), mats.darkPlastic, 0.55, 0, 0.05);
    door.add(doorPanel, handle);
    door.position.set(0, 0.78, 0.56);
    register("door", door, new THREE.Vector3(0, 0, 1));

    /* Control screen + power button (front top) */
    var screen = new THREE.Group();
    var display = mesh(new THREE.BoxGeometry(0.56, 0.3, 0.03), mats.screen, 0, 0, 0);
    var button = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16), mats.darkPlastic, 0.42, -0.02, 0);
    button.rotation.x = Math.PI / 2;
    screen.add(display, button);
    screen.position.set(-0.35, 1.28, 0.58);
    register("screen", screen, new THREE.Vector3(0, 0.4, 1));

    /* Internal components (hidden by default) */
    var internals = new THREE.Group();
    var uvTube = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 16), mats.uv, 0, 0.32, 0);
    uvTube.rotation.z = Math.PI / 2;
    var uvCap1 = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 16), mats.darkPlastic, -0.78, 0.32, 0);
    uvCap1.rotation.z = Math.PI / 2;
    var uvCap2 = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 16), mats.darkPlastic, 0.78, 0.32, 0);
    uvCap2.rotation.z = Math.PI / 2;
    var pump = mesh(new THREE.BoxGeometry(0.46, 0.36, 0.4), mats.pump, -0.6, -0.42, 0.1);
    var pumpPipe = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 12), mats.pump, -0.6, -0.15, 0.1);
    var battery = mesh(new THREE.BoxGeometry(0.62, 0.42, 0.5), mats.battery, 0.55, -0.4, 0.05);
    var filter = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.95, 20), mats.filter, 0.35, -0.28, -0.05);
    filter.rotation.z = Math.PI / 2;
    internals.add(uvTube, uvCap1, uvCap2, pump, pumpPipe, battery, filter);
    internals.position.set(0, 0.82, 0);
    internals.visible = state.visibility.internals;
    register("internals", internals, new THREE.Vector3(0, -0.55, 0.45));

    /* Per-part explode offsets for internals are relative to the group;
       the group itself shifts down-front when exploded. */
    T.product.traverse(function (o) {
      if (o.isMesh) o.castShadow = true;
    });
  }

  /* ---------- Scene setup ---------- */
  function initThree() {
    var viewport = el("#studio-viewport");
    var canvas = el("#studio-canvas");

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    } catch (err) {
      el("#studio-fallback").classList.remove("hidden");
      el("#studio-hint").classList.add("hidden");
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0D1319);
    scene.fog = new THREE.Fog(0x0D1319, 11, 22);

    var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);

    /* Lighting: hemisphere fill + warm key + teal rim */
    scene.add(new THREE.HemisphereLight(0x9FB4C8, 0x131A21, 0.75));
    var key = new THREE.DirectionalLight(0xFFF1DC, 1.15);
    key.position.set(4.5, 6.5, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4; key.shadow.camera.right = 4;
    key.shadow.camera.top = 4; key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0004;
    scene.add(key);
    var rim = new THREE.DirectionalLight(0x43B5A0, 0.4);
    rim.position.set(-4, 3, -4.5);
    scene.add(rim);

    /* Floor: grid + soft shadow catcher */
    var grid = new THREE.GridHelper(12, 24, 0x2A3742, 0x18222C);
    grid.position.y = 0;
    scene.add(grid);
    var catcher = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 40),
      new THREE.ShadowMaterial({ opacity: 0.32 })
    );
    catcher.rotation.x = -Math.PI / 2;
    catcher.receiveShadow = true;
    scene.add(catcher);

    T = {
      renderer: renderer,
      scene: scene,
      camera: camera,
      product: new THREE.Group(),
      cam: { theta: CAM_HOME.theta, phi: CAM_HOME.phi, radius: CAM_HOME.radius, target: new THREE.Vector3(0, 0.85, 0) },
      viewport: viewport
    };
    scene.add(T.product);

    buildProduct();
    T.product.scale.set(state.scale, state.scale, state.scale);

    bindControls(canvas);
    observeResize(viewport);
    requestAnimationFrame(tick);
    return true;
  }

  /* ---------- Custom orbit controls (drag rotate, wheel zoom, dblclick reset) ---------- */
  function bindControls(canvas) {
    var dragging = false;
    var lastX = 0, lastY = 0;

    canvas.addEventListener("pointerdown", function (e) {
      dragging = true;
      lastX = e.clientX; lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("dragging");
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX;
      var dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      T.cam.theta -= dx * 0.006;
      T.cam.phi = Math.min(1.45, Math.max(0.35, T.cam.phi - dy * 0.005));
    });
    function endDrag() {
      dragging = false;
      canvas.classList.remove("dragging");
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener("wheel", function (e) {
      e.preventDefault();
      var factor = e.deltaY > 0 ? 1.09 : 0.92;
      T.cam.radius = Math.min(11, Math.max(3.2, T.cam.radius * factor));
    }, { passive: false });

    canvas.addEventListener("dblclick", resetCamera);

    el("#studio-reset-cam").addEventListener("click", resetCamera);
  }

  function resetCamera() {
    T.cam.theta = CAM_HOME.theta;
    T.cam.phi = CAM_HOME.phi;
    T.cam.radius = CAM_HOME.radius;
  }

  function observeResize(viewport) {
    function apply() {
      var w = viewport.clientWidth;
      var h = viewport.clientHeight;
      if (!w || !h) return;
      T.renderer.setSize(w, h, false);
      T.camera.aspect = w / h;
      T.camera.updateProjectionMatrix();
    }
    if (window.ResizeObserver) {
      new ResizeObserver(apply).observe(viewport);
    }
    apply();
  }

  /* ---------- Render loop ---------- */
  function tick() {
    requestAnimationFrame(tick);
    if (!T || !T.viewport.offsetParent) return; /* panel hidden: skip render */

    /* Ease exploded factor toward target */
    var target = state.exploded ? 1 : 0;
    state.explodeT += (target - state.explodeT) * 0.1;
    if (Math.abs(target - state.explodeT) < 0.001) state.explodeT = target;
    if (state.explodeT > 0) {
      parts.forEach(function (p) {
        p.obj.position.copy(p.base).addScaledVector(p.dir, state.explodeT * 0.95);
      });
    }

    /* Camera from spherical coords */
    var c = T.cam;
    var sp = Math.sin(c.phi), cp = Math.cos(c.phi);
    T.camera.position.set(
      c.target.x + c.radius * sp * Math.sin(c.theta),
      c.target.y + c.radius * cp,
      c.target.z + c.radius * sp * Math.cos(c.theta)
    );
    T.camera.lookAt(c.target);

    T.renderer.render(T.scene, T.camera);
  }

  /* ---------- Dimension readouts ---------- */
  function updateDims() {
    el("#dim-w").textContent = Math.round(BASE.w * state.scale) + " mm";
    el("#dim-d").textContent = Math.round(BASE.d * state.scale) + " mm";
    el("#dim-h").textContent = Math.round(BASE.h * state.scale) + " mm";
    el("#dim-scale").textContent = Math.round(state.scale * 100) + "%";
  }

  /* ---------- Shared state API (used by interactions + copilot) ---------- */
  LuBan.studio = {
    state: state,
    materials: MATERIALS,
    base: BASE,
    ready: function () { return !!T; },
    setMaterial: function (name) {
      if (!MATERIALS[name] || !T) return;
      state.material = name;
      var M = MATERIALS[name];
      T.mats.enclosure.color.setHex(M.color);
      T.mats.enclosure.metalness = M.metalness;
      T.mats.enclosure.roughness = M.roughness;
      var doorColor = name === "aluminum" ? 0x9AA4AE : 0x323C46;
      T.mats.door.color.setHex(doorColor);
      T.mats.door.metalness = M.metalness * 0.9;
      T.mats.door.roughness = Math.min(1, M.roughness + 0.08);
      el("#studio-material-badge").textContent = M.label;
    },
    setScale: function (factor) {
      state.scale = Math.min(1.4, Math.max(0.55, factor));
      if (T) T.product.scale.set(state.scale, state.scale, state.scale);
      updateDims();
    },
    setExploded: function (on) {
      state.exploded = !!on;
      var btn = el("#studio-explode");
      if (btn) {
        btn.classList.toggle("active", state.exploded);
        btn.querySelector("span").textContent = state.exploded ? "Assembled view" : "Exploded view";
      }
    },
    setVisibility: function (key, visible) {
      state.visibility[key] = !!visible;
      parts.forEach(function (p) {
        if (p.key === key) p.obj.visible = !!visible;
      });
    },
    reset: function () {
      this.setMaterial("aluminum");
      this.setScale(1);
      this.setExploded(false);
      this.setVisibility("internals", false);
      ["enclosure", "solar", "ports", "door", "screen"].forEach(function (k) {
        LuBan.studio.setVisibility(k, true);
      });
      resetCamera();
    },
    updateDims: updateDims,
    debugCam: function () {
      if (!T) return null;
      return { theta: T.cam.theta, phi: T.cam.phi, radius: T.cam.radius };
    },
    partVisible: function (key) {
      var p = parts.find(function (x) { return x.key === key; });
      return p ? p.obj.visible : null;
    }
  };

  /* ---------- Lazy init on first open ---------- */
  function showFallback() {
    var fb = el("#studio-fallback");
    var hint = el("#studio-hint");
    if (fb) fb.classList.remove("hidden");
    if (hint) hint.classList.add("hidden");
  }

  LuBan.demoInit.studio = function () {
    if (!window.THREE) {
      showFallback();
      return;
    }
    try {
      if (initThree()) {
        updateDims();
        LuBan.refreshIcons();
        if (typeof LuBan.studioInteractions === "function") LuBan.studioInteractions();
      }
    } catch (err) {
      showFallback();
      throw err; /* stay unready so a later activation can retry */
    }
  };

  /* ============================================================
     INTERACTIONS: component tree, view buttons, design copilot
     ============================================================ */
  var TREE_DEFS = [
    { key: "enclosure", name: "Enclosure", icon: "box" },
    { key: "solar", name: "Solar panel", icon: "sun" },
    { key: "ports", name: "Inlet / outlet ports", icon: "arrow-left-right" },
    { key: "door", name: "Filter door", icon: "door-closed" },
    { key: "screen", name: "Control screen", icon: "monitor" },
    { key: "internals", name: "Internal components", icon: "cog" }
  ];
  var treeItems = {}; /* key -> { row, btn } */

  var RECOS = {
    abs: "ABS enclosure: injection molding becomes economical above roughly 500 units. For prototypes, CNC machining or SLS 3D printing. Add 1-2 degrees of draft for molding.",
    aluminum: "Aluminum enclosure: sheet-metal bending with powder coating suits small batches, CNC milling for one-off prototypes. Anodizing recommended for outdoor exposure."
  };

  function logEl() { return el("#studio-ai-log"); }

  function scrollLog() {
    var log = logEl();
    log.scrollTop = log.scrollHeight;
  }

  function addMsg(role, html) {
    var msg = document.createElement("div");
    msg.className = "studio-msg " + role;
    if (role === "user") msg.textContent = html;
    else msg.innerHTML = html;
    logEl().appendChild(msg);
    scrollLog();
    return msg;
  }

  function addReco(text) {
    var reco = document.createElement("div");
    reco.className = "studio-reco";
    var strong = document.createElement("strong");
    strong.textContent = "Manufacturing recommendation";
    reco.appendChild(strong);
    reco.appendChild(document.createTextNode(text));
    logEl().appendChild(reco);
    scrollLog();
  }

  function dimsText() {
    var s = state.scale;
    return Math.round(BASE.w * s) + " x " + Math.round(BASE.d * s) + " x " + Math.round(BASE.h * s) + " mm";
  }

  /* ---------- Component tree ---------- */
  function setEye(key, visible) {
    var item = treeItems[key];
    if (!item) return;
    item.row.classList.toggle("off", !visible);
    item.btn.innerHTML = '<i data-lucide="' + (visible ? "eye" : "eye-off") + '"></i>';
    item.btn.setAttribute("aria-label", (visible ? "Hide " : "Show ") + item.name);
  }

  function syncTree() {
    TREE_DEFS.forEach(function (def) {
      setEye(def.key, state.visibility[def.key]);
    });
    LuBan.refreshIcons();
  }

  function buildTree() {
    var wrap = el("#studio-tree");
    wrap.innerHTML = "";
    TREE_DEFS.forEach(function (def) {
      var row = document.createElement("div");
      row.className = "studio-tree-item";
      var icon = document.createElement("i");
      icon.setAttribute("data-lucide", def.icon);
      var name = document.createElement("span");
      name.className = "studio-tree-name";
      name.textContent = def.name;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "studio-tree-eye";
      btn.addEventListener("click", function () {
        var next = !state.visibility[def.key];
        LuBan.studio.setVisibility(def.key, next);
        setEye(def.key, next);
        LuBan.refreshIcons();
      });
      row.appendChild(icon);
      row.appendChild(name);
      row.appendChild(btn);
      wrap.appendChild(row);
      treeItems[def.key] = { row: row, btn: btn, name: def.name };
    });
    syncTree();
  }

  /* ---------- Copilot command parser ---------- */
  function applyMaterialCmd(name) {
    LuBan.studio.setMaterial(name);
    var label = name === "abs" ? "ABS plastic" : "brushed aluminum";
    addMsg("ai", "Done. The enclosure is now <strong>" + label + "</strong>. The model updates in place, drag it to inspect the finish.");
    addReco(RECOS[name]);
  }

  function applyScaleCmd(factor, note) {
    var prev = state.scale;
    LuBan.studio.setScale(factor);
    var pct = Math.round(state.scale * 100);
    addMsg("ai", "Enclosure scaled to <strong>" + pct + "%</strong>. Overall dimensions are now <strong>" + dimsText() + "</strong>." + (note ? " " + note : ""));
    if (state.scale <= 0.75 && prev > 0.75) {
      addReco("At this size the standard UV lamp no longer fits. A compact 6 W UV module is suggested; the BOM would be updated accordingly.");
    }
  }

  function handleCommand(raw) {
    var text = raw.toLowerCase();
    addMsg("user", raw);

    var pctSmaller = text.match(/(\d+)\s*%\s*(smaller|reduction|less)/);
    var pctLarger = text.match(/(\d+)\s*%\s*(larger|bigger|more)/);

    if (/\breset\b/.test(text)) {
      LuBan.studio.reset();
      syncTree();
      addMsg("ai", "Design restored to the baseline concept: brushed aluminum enclosure at <strong>" + dimsText() + "</strong>, fully assembled.");
      return;
    }
    if (pctSmaller) {
      applyScaleCmd(state.scale * (1 - parseInt(pctSmaller[1], 10) / 100), "Internals and mounting points adjust proportionally.");
      return;
    }
    if (pctLarger) {
      applyScaleCmd(state.scale * (1 + parseInt(pctLarger[1], 10) / 100), "Internals and mounting points adjust proportionally.");
      return;
    }
    if (/smaller|shrink|reduce/.test(text)) {
      applyScaleCmd(state.scale * 0.8, "Applied a standard 20% reduction.");
      return;
    }
    if (/larger|bigger|increase|grow/.test(text)) {
      applyScaleCmd(state.scale * 1.15, "Applied a 15% increase.");
      return;
    }
    if (/abs|plastic|polymer/.test(text)) {
      applyMaterialCmd("abs");
      return;
    }
    if (/aluminum|aluminium|metal/.test(text)) {
      applyMaterialCmd("aluminum");
      return;
    }
    if (/explod/.test(text)) {
      LuBan.studio.setExploded(true);
      addMsg("ai", "Exploded view engaged. Every module separates along its assembly axis so you can see how the unit comes apart.");
      return;
    }
    if (/assembl|collapse|together|put back/.test(text)) {
      LuBan.studio.setExploded(false);
      addMsg("ai", "Reassembled. The concept is back to its production arrangement.");
      return;
    }
    if (/hide\s+(internal|inside)/.test(text)) {
      LuBan.studio.setVisibility("internals", false);
      syncTree();
      addMsg("ai", "Internal components hidden.");
      return;
    }
    if (/internal|inside|internals|uv|pump|battery/.test(text)) {
      LuBan.studio.setVisibility("internals", true);
      syncTree();
      addMsg("ai", "Internal components revealed: <strong>UV sterilization tube</strong>, <strong>DC pump</strong>, <strong>battery pack</strong> and <strong>filter cartridge</strong>. Try the exploded view to see how they fit together.");
      return;
    }
    if (/solar/.test(text)) {
      var nextSolar = !state.visibility.solar;
      LuBan.studio.setVisibility("solar", nextSolar);
      syncTree();
      addMsg("ai", nextSolar ? "Solar panel restored on the top rail." : "Solar panel hidden. The mounting rails remain part of the enclosure.");
      return;
    }
    if (/dimension|size|how big|measure/.test(text)) {
      addMsg("ai", "Current overall dimensions: <strong>" + dimsText() + "</strong> (scale " + Math.round(state.scale * 100) + "%). Ask me to make it smaller or larger.");
      return;
    }
    addMsg("ai", "I can adjust this concept in a few ways: change <strong>materials</strong> (aluminum or ABS), <strong>scale</strong> (\"make it 20% smaller\"), show <strong>internal components</strong>, or switch to an <strong>exploded view</strong>. The suggestions below are good starting points.");
  }

  /* ---------- Wire everything ---------- */
  LuBan.studioInteractions = function () {
    buildTree();

    el("#studio-explode").addEventListener("click", function () {
      var next = !state.exploded;
      LuBan.studio.setExploded(next);
      addMsg("ai", next
        ? "Exploded view engaged. Every module separates along its assembly axis."
        : "Reassembled. The concept is back to its production arrangement.");
    });

    el("#studio-reset").addEventListener("click", function () {
      LuBan.studio.reset();
      syncTree();
      addMsg("ai", "Design restored to the baseline concept: brushed aluminum enclosure at <strong>" + dimsText() + "</strong>, fully assembled.");
    });

    /* Suggestion chips */
    var chips = [
      "Make it 20% smaller",
      "Switch to ABS plastic",
      "Show internal components",
      "Exploded view",
      "Reset design"
    ];
    var chipWrap = el("#studio-ai-chips");
    chips.forEach(function (label) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.textContent = label;
      chip.addEventListener("click", function () { handleCommand(label); });
      chipWrap.appendChild(chip);
    });

    /* Free-form commands */
    el("#studio-ai-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var input = el("#studio-ai-input");
      var text = input.value.trim();
      if (!text) return;
      input.value = "";
      handleCommand(text);
    });

    addMsg("ai", "I drafted this concept from your consultation: a <strong>" + dimsText() + "</strong> enclosure with a top-mounted solar array, front filter access and a sealed control display. Ask me to change materials, resize it, or explore what is inside.");
    LuBan.refreshIcons();
  };
})();
