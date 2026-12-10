/* ============================================================
   LU BAN - bom.js
   Demo F: editable bill of materials with live totals,
   alternative-part swaps, undo remove, CSV export.
   ============================================================ */
(function () {
  "use strict";

  var items = null;            // working copy of LuBan.data.bom
  var removed = null;          // { item, index } pending undo
  var undoTimer = null;
  var popover = null;          // open swap popover element

  function el(sel, root) { return LuBan.el(sel, root); }

  function fmt(n) {
    var v = Math.round(n * 100) / 100;
    return "$" + (Number.isInteger(v) ? v : v.toFixed(2));
  }

  function clone(data) {
    return JSON.parse(JSON.stringify(data));
  }

  function markEdited() {
    LuBan.state.bomEdited = true;
    el("#bom-status").textContent = "Edited";
    el("#bom-reset").classList.remove("hidden");
  }

  /* ---------- Totals ---------- */
  function totals() {
    var cost = 0, qty = 0, lead = 0;
    items.forEach(function (it) {
      cost += it.qty * it.cost;
      qty += it.qty;
      if (it.lead > lead) lead = it.lead;
    });
    return { cost: cost, qty: qty, lead: lead, lines: items.length };
  }

  function renderStats() {
    var t = totals();
    el("#bom-total").textContent = fmt(t.cost);
    el("#bom-count").textContent = t.qty;
    el("#bom-lines").textContent = t.lines + " line item" + (t.lines === 1 ? "" : "s");
    el("#bom-lead").textContent = t.lead + (t.lead === 1 ? " day" : " days");
  }

  /* ---------- Rows ---------- */
  var AVAIL_CLASS = { "In stock": "badge-teal", "Limited": "badge-gold" };

  function buildRow(it) {
    var tr = document.createElement("tr");
    tr.dataset.id = it.id;

    // Component
    var tdName = document.createElement("td");
    var nm = document.createElement("div");
    nm.className = "bom-name";
    nm.textContent = it.component;
    if (it.swapped) {
      var sw = document.createElement("span");
      sw.className = "badge badge-gold bom-swapped";
      sw.innerHTML = '<i data-lucide="repeat"></i>alternative';
      nm.appendChild(sw);
    }
    var cat = document.createElement("span");
    cat.className = "tag bom-cat";
    cat.textContent = it.category;
    tdName.appendChild(nm);
    tdName.appendChild(cat);

    // Qty
    var tdQty = document.createElement("td");
    tdQty.className = "bom-num";
    var qty = document.createElement("input");
    qty.type = "number";
    qty.min = "1";
    qty.step = "1";
    qty.value = it.qty;
    qty.className = "bom-qty";
    qty.setAttribute("aria-label", "Quantity for " + it.component);
    qty.addEventListener("change", function () {
      var v = Math.max(1, Math.round(parseFloat(qty.value) || 1));
      qty.value = v;
      if (v !== it.qty) {
        it.qty = v;
        markEdited();
        refreshRow(tr, it);
        renderStats();
      }
    });
    tdQty.appendChild(qty);
    tdQty.appendChild(document.createTextNode(" " + it.unit));

    // Unit cost
    var tdUnit = document.createElement("td");
    tdUnit.className = "bom-num bom-cost";
    tdUnit.textContent = fmt(it.cost);

    // Line total
    var tdLine = document.createElement("td");
    tdLine.className = "bom-num bom-line";
    tdLine.textContent = fmt(it.qty * it.cost);

    // Availability
    var tdAvail = document.createElement("td");
    var av = document.createElement("span");
    av.className = "badge " + (AVAIL_CLASS[it.availability] || "badge-muted");
    av.textContent = it.availability;
    tdAvail.appendChild(av);

    // Lead
    var tdLead = document.createElement("td");
    tdLead.className = "bom-num";
    tdLead.textContent = it.lead + " d";

    // Actions
    var tdAct = document.createElement("td");
    tdAct.className = "bom-actions-col";
    var act = document.createElement("div");
    act.className = "bom-actions";
    if (it.alt) {
      var swap = document.createElement("button");
      swap.type = "button";
      swap.className = "bom-icon-btn";
      swap.title = "View alternative part";
      swap.innerHTML = '<i data-lucide="repeat"></i>';
      swap.addEventListener("click", function (e) {
        e.stopPropagation();
        openSwap(it, swap);
      });
      act.appendChild(swap);
    }
    var edit = document.createElement("button");
    edit.type = "button";
    edit.className = "bom-icon-btn";
    edit.title = "Edit component";
    edit.innerHTML = '<i data-lucide="pencil"></i>';
    edit.addEventListener("click", function () { openEditor(it); });
    var del = document.createElement("button");
    del.type = "button";
    del.className = "bom-icon-btn danger";
    del.title = "Remove component";
    del.innerHTML = '<i data-lucide="trash-2"></i>';
    del.addEventListener("click", function () { removeItem(it); });
    act.appendChild(edit);
    act.appendChild(del);
    tdAct.appendChild(act);

    tr.appendChild(tdName);
    tr.appendChild(tdQty);
    tr.appendChild(tdUnit);
    tr.appendChild(tdLine);
    tr.appendChild(tdAvail);
    tr.appendChild(tdLead);
    tr.appendChild(tdAct);
    return tr;
  }

  function refreshRow(tr, it) {
    el(".bom-line", tr).textContent = fmt(it.qty * it.cost);
    el(".bom-cost", tr).textContent = fmt(it.cost);
  }

  function renderTable() {
    closePopover();
    var tbody = el("#bom-tbody");
    tbody.innerHTML = "";
    items.forEach(function (it) { tbody.appendChild(buildRow(it)); });
    el("#bom-empty").classList.toggle("hidden", items.length > 0);
    renderStats();
    LuBan.refreshIcons();
  }

  /* ---------- Remove + undo ---------- */
  function removeItem(it) {
    var idx = items.indexOf(it);
    if (idx === -1) return;
    items.splice(idx, 1);
    removed = { item: it, index: idx };
    markEdited();
    renderTable();
    showUndo(it.component);
  }

  function showUndo(name) {
    var bar = el("#bom-undo");
    el("#bom-undo-text").textContent = '"' + name + '" removed from the BOM';
    bar.classList.remove("hidden");
    LuBan.refreshIcons(bar);
    clearTimeout(undoTimer);
    undoTimer = setTimeout(function () {
      bar.classList.add("hidden");
      removed = null;
    }, 6000);
  }

  function undoRemove() {
    if (!removed) return;
    items.splice(Math.min(removed.index, items.length), 0, removed.item);
    removed = null;
    clearTimeout(undoTimer);
    el("#bom-undo").classList.add("hidden");
    renderTable();
    LuBan.toast("Component restored.", { icon: "undo-2" });
  }

  /* ---------- Swap popover ---------- */
  function closePopover() {
    if (popover) { popover.remove(); popover = null; }
  }

  function openSwap(it, anchorBtn) {
    closePopover();
    var app = el(".bom-app");
    var aR = anchorBtn.getBoundingClientRect();
    var pR = app.getBoundingClientRect();

    var delta = Math.round((it.alt.cost - it.cost) * 100) / 100;
    var pop = document.createElement("div");
    pop.className = "swap-pop";
    pop.innerHTML =
      '<p class="swap-pop-title"><i data-lucide="repeat"></i>Alternative part</p>' +
      '<p class="swap-pop-name"></p>' +
      '<p class="swap-pop-note"></p>' +
      '<p class="swap-pop-delta ' + (delta > 0 ? "up" : "down") + '"></p>';
    pop.querySelector(".swap-pop-delta").textContent =
      (delta > 0 ? "+$" : delta < 0 ? "-$" : "") + (delta === 0 ? "Same cost as current" : Math.abs(delta) + " vs current");
    pop.querySelector(".swap-pop-name").textContent = it.alt.name;
    pop.querySelector("p.swap-pop-note").textContent = it.alt.note || "";
    var actions = document.createElement("div");
    actions.className = "swap-pop-actions";
    var use = document.createElement("button");
    use.type = "button";
    use.className = "btn btn-primary btn-sm";
    use.textContent = "Use alternative";
    use.addEventListener("click", function () {
      var old = { name: it.component, cost: it.cost, note: "Original component" };
      it.component = it.alt.name;
      it.cost = it.alt.cost;
      it.alt = old;
      it.swapped = !it.swapped;
      markEdited();
      closePopover();
      renderTable();
      LuBan.toast("Swapped to " + it.component + ".", { icon: "repeat" });
    });
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn btn-ghost btn-sm";
    cancel.textContent = "Keep current";
    cancel.addEventListener("click", closePopover);
    actions.appendChild(use);
    actions.appendChild(cancel);
    pop.appendChild(actions);

    app.appendChild(pop);
    var w = 260;
    var left = aR.left - pR.left + app.scrollLeft - w + aR.width;
    if (left < 8) left = 8;
    pop.style.width = w + "px";
    pop.style.left = left + "px";
    pop.style.top = (aR.bottom - pR.top + app.scrollTop + 8) + "px";
    popover = pop;
    LuBan.refreshIcons(pop);

    setTimeout(function () {
      document.addEventListener("mousedown", onDocDown);
    }, 0);
  }

  function onDocDown(e) {
    if (popover && !popover.contains(e.target)) {
      closePopover();
      document.removeEventListener("mousedown", onDocDown);
    }
  }

  /* ---------- Add / edit modal ---------- */
  function openEditor(it) {
    var isNew = !it;
    var cats = [];
    items.forEach(function (x) { if (cats.indexOf(x.category) === -1) cats.push(x.category); });
    LuBan.data.bom.forEach(function (x) { if (cats.indexOf(x.category) === -1) cats.push(x.category); });

    var html =
      '<div class="bom-form">' +
        '<p class="compare-modal-title">' + (isNew ? "Add component" : "Edit component") + '</p>' +
        '<p class="compare-modal-sub">Values feed straight into the totals above.</p>' +
        '<label class="bom-field"><span>Component name</span><input type="text" id="bf-name" maxlength="60"></label>' +
        '<div class="bom-field-row">' +
          '<label class="bom-field"><span>Category</span><input type="text" id="bf-cat" list="bf-cats" maxlength="24"><datalist id="bf-cats"></datalist></label>' +
          '<label class="bom-field"><span>Unit</span><input type="text" id="bf-unit" maxlength="10" placeholder="pc"></label>' +
        '</div>' +
        '<div class="bom-field-row">' +
          '<label class="bom-field"><span>Quantity</span><input type="number" id="bf-qty" min="1" step="1"></label>' +
          '<label class="bom-field"><span>Unit cost (USD)</span><input type="number" id="bf-cost" min="0" step="0.5"></label>' +
        '</div>' +
        '<div class="bom-field-row">' +
          '<label class="bom-field"><span>Availability</span><select class="select" id="bf-avail">' +
            '<option>In stock</option><option>Limited</option><option>Out of stock</option>' +
          '</select></label>' +
          '<label class="bom-field"><span>Lead time (days)</span><input type="number" id="bf-lead" min="0" step="1"></label>' +
        '</div>' +
        '<p class="bom-form-err hidden" id="bf-err">Please enter a name, a quantity of at least 1 and a cost of 0 or more.</p>' +
        '<button class="btn btn-primary block" type="button" id="bf-save"><i data-lucide="check"></i>' + (isNew ? "Add to BOM" : "Save changes") + '</button>' +
      '</div>';

    LuBan.modal.open(html, {
      onOpen: function (overlay) {
        var dl = el("#bf-cats", overlay);
        cats.forEach(function (c) {
          var o = document.createElement("option");
          o.value = c;
          dl.appendChild(o);
        });
        el("#bf-name", overlay).value = it ? it.component : "";
        el("#bf-cat", overlay).value = it ? it.category : "";
        el("#bf-unit", overlay).value = it ? it.unit : "pc";
        el("#bf-qty", overlay).value = it ? it.qty : 1;
        el("#bf-cost", overlay).value = it ? it.cost : 10;
        el("#bf-avail", overlay).value = it ? it.availability : "In stock";
        el("#bf-lead", overlay).value = it ? it.lead : 3;

        el("#bf-save", overlay).addEventListener("click", function () {
          var name = el("#bf-name", overlay).value.trim();
          var qtyV = Math.round(parseFloat(el("#bf-qty", overlay).value));
          var costV = parseFloat(el("#bf-cost", overlay).value);
          var leadV = Math.round(parseFloat(el("#bf-lead", overlay).value));
          var err = el("#bf-err", overlay);
          if (!name || !(qtyV >= 1) || !(costV >= 0)) {
            err.classList.remove("hidden");
            return;
          }
          var target = it;
          if (isNew) {
            target = { id: "b-user-" + Date.now(), alt: null };
            items.push(target);
          }
          target.component = name;
          target.category = el("#bf-cat", overlay).value.trim() || "Custom";
          target.unit = el("#bf-unit", overlay).value.trim() || "pc";
          target.qty = qtyV;
          target.cost = Math.round(costV * 100) / 100;
          target.availability = el("#bf-avail", overlay).value;
          target.lead = isNaN(leadV) || leadV < 0 ? 0 : leadV;
          markEdited();
          LuBan.modal.close();
          renderTable();
          LuBan.toast(isNew ? "Component added to the BOM." : "Component updated.", { icon: "check" });
        });
        LuBan.refreshIcons(overlay);
      }
    });
  }

  /* ---------- CSV export ---------- */
  function csvCell(v) {
    v = String(v);
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }

  function exportCsv() {
    var rows = [["Component", "Category", "Qty", "Unit", "Unit Cost (USD)", "Line Total (USD)", "Availability", "Lead (days)"]];
    items.forEach(function (it) {
      rows.push([it.component, it.category, it.qty, it.unit, it.cost, Math.round(it.qty * it.cost * 100) / 100, it.availability, it.lead]);
    });
    var t = totals();
    rows.push([]);
    rows.push(["TOTAL", "", t.qty, "", "", Math.round(t.cost * 100) / 100, "", ""]);
    var csv = rows.map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
    var blob = new Blob([csv], { type: "text/csv" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "luban-bom-solar-purifier.csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 400);
    LuBan.toast("BOM exported as CSV (" + items.length + " line items).", { icon: "download" });
  }

  /* ---------- Reset ---------- */
  function resetBom() {
    items = clone(LuBan.data.bom);
    removed = null;
    clearTimeout(undoTimer);
    el("#bom-undo").classList.add("hidden");
    LuBan.state.bomEdited = false;
    el("#bom-status").textContent = "Generated";
    el("#bom-reset").classList.add("hidden");
    renderTable();
    LuBan.toast("BOM reset to the generated version.", { icon: "rotate-ccw" });
  }

  /* ---------- Shared API for other demos (dashboard) ---------- */
  LuBan.getBom = function () {
    if (!items) items = clone(LuBan.data.bom);
    return { items: items, totals: totals() };
  };

  /* ---------- Lazy init ---------- */
  LuBan.demoInit.bom = function () {
    items = clone(LuBan.data.bom);
    renderTable();
    if (LuBan.state.bomEdited) {
      el("#bom-status").textContent = "Edited";
      el("#bom-reset").classList.remove("hidden");
    }
    el("#bom-add").addEventListener("click", function () { openEditor(null); });
    el("#bom-export").addEventListener("click", exportCsv);
    el("#bom-undo-btn").addEventListener("click", undoRemove);
    el("#bom-reset").addEventListener("click", resetBom);
    LuBan.refreshIcons();
  };
})();
