(function () {
  var FUELS = {
    e10:     { name: "Super E10", unit: "Liter", priceUnit: "€/Liter", ph: "40", phP: "1,75" },
    diesel:  { name: "Diesel",    unit: "Liter", priceUnit: "€/Liter", ph: "45", phP: "1,65" },
    autogas: { name: "Autogas",   unit: "Liter", priceUnit: "€/Liter", ph: "40", phP: "0,85" },
    strom:   { name: "Strom",     unit: "kWh",   priceUnit: "€/kWh",   ph: "40", phP: "0,45" }
  };
  var MONTHS = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
  var $ = function (id) { return document.getElementById(id); };
  var monthsEl = $("months"), fuel = $("fuel");

  function num(v) { return parseFloat(String(v).replace(",", ".")); }
  function eur(v) { return v.toLocaleString("de-DE", { style: "currency", currency: "EUR" }); }
  function fmt(v, d) { return v.toLocaleString("de-DE", { maximumFractionDigits: d == null ? 1 : d }); }
  function cur() { return FUELS[fuel.value]; }

  function entryHtml() {
    var f = cur();
    return '<div class="entry">' +
      '<input type="text" inputmode="decimal" class="q" placeholder="' + f.ph + '" aria-label="Menge in ' + f.unit + '">' +
      '<input type="text" inputmode="decimal" class="p" placeholder="' + f.phP + '" aria-label="Preis in ' + f.priceUnit + '">' +
      '<div class="sum">–</div>' +
      '<button type="button" class="rm" title="Zeile entfernen" aria-label="Zeile entfernen">×</button></div>';
  }
  function headHtml() {
    var f = cur();
    return '<div class="cols"><span class="c-q">Menge (' + f.unit + ')</span><span class="c-p">Preis (' + f.priceUnit + ')</span><span style="text-align:right">Summe</span><span></span></div>';
  }

  function build() {
    monthsEl.innerHTML = "";
    MONTHS.forEach(function (name, i) {
      var m = document.createElement("div");
      m.className = "month";
      m.innerHTML = '<div class="month-head"><b>' + name + '</b><span class="month-total">0,00 €</span></div>' +
        headHtml() + '<div class="entries">' + entryHtml() + '</div>' +
        '<button type="button" class="add">+ Tankung hinzufügen</button>';
      monthsEl.appendChild(m);
    });
  }

  function updateMonth(m) {
    var total = 0;
    m.querySelectorAll(".entry").forEach(function (e) {
      var q = num(e.querySelector(".q").value), p = num(e.querySelector(".p").value);
      var s = e.querySelector(".sum");
      if (q > 0 && p > 0) { total += q * p; s.textContent = eur(q * p); } else s.textContent = "–";
    });
    m.querySelector(".month-total").textContent = eur(total);
  }

  monthsEl.addEventListener("input", function (e) {
    e.target.classList.remove("invalid");
    var m = e.target.closest(".month"); if (m) updateMonth(m);
  });
  monthsEl.addEventListener("click", function (e) {
    var m = e.target.closest(".month"); if (!m) return;
    if (e.target.classList.contains("add")) {
      m.querySelector(".entries").insertAdjacentHTML("beforeend", entryHtml());
      m.querySelector(".entries").lastElementChild.querySelector(".q").focus();
    } else if (e.target.classList.contains("rm")) {
      var list = m.querySelector(".entries");
      if (list.children.length > 1) e.target.closest(".entry").remove();
      else list.querySelectorAll("input").forEach(function (i) { i.value = ""; });
      updateMonth(m);
    }
  });

  function applyFuel() {
    var f = cur();
    document.querySelectorAll(".c-q").forEach(function (n) { n.textContent = "Menge (" + f.unit + ")"; });
    document.querySelectorAll(".c-p").forEach(function (n) { n.textContent = "Preis (" + f.priceUnit + ")"; });
    document.querySelectorAll(".q").forEach(function (n) { n.placeholder = f.ph; n.setAttribute("aria-label", "Menge in " + f.unit); });
    document.querySelectorAll(".p").forEach(function (n) { n.placeholder = f.phP; n.setAttribute("aria-label", "Preis in " + f.priceUnit); });
    $("result").hidden = true;
  }

  function setErr(id, msg) {
    $("err-" + id).textContent = msg || "";
    var el = $(id); if (el) el.classList.toggle("invalid", !!msg);
  }

  function calculate() {
    var ok = true;
    if (!$("state").value) { setErr("state", "Wähle ein Bundesland."); ok = false; } else setErr("state");
    if (!$("city").value.trim()) { setErr("city", "Gib deine Stadt oder deinen Kreis ein."); ok = false; } else setErr("city");

    var total = 0, qty = 0, n = 0, bad = false;
    document.querySelectorAll(".entry").forEach(function (e) {
      var qi = e.querySelector(".q"), pi = e.querySelector(".p");
      var q = num(qi.value), p = num(pi.value);
      var hasQ = qi.value.trim() !== "", hasP = pi.value.trim() !== "";
      if (!hasQ && !hasP) return;
      if (!(q > 0) || !(p > 0)) {
        bad = true;
        if (!(q > 0)) qi.classList.add("invalid");
        if (!(p > 0)) pi.classList.add("invalid");
        return;
      }
      total += q * p; qty += q; n++;
    });

    var h = $("err-hist");
    if (bad) { h.textContent = "Bei markierten Zeilen fehlt die Menge oder der Preis (Zahl größer 0)."; ok = false; }
    else if (n === 0) { h.textContent = "Trag mindestens eine Tankung mit Menge und Preis ein."; ok = false; }
    else h.textContent = "";
    if (!ok) { $("result").hidden = true; return; }

    var f = cur();
    $("res-total").textContent = eur(total);
    $("st-month").textContent = eur(total / 12);
    $("st-price-l").textContent = "Ø Preis pro " + f.unit;
    $("st-price").textContent = fmt(total / qty, 3) + " €";
    $("st-qty").textContent = fmt(qty) + " " + f.unit;
    $("st-n").textContent = n;
    try { sessionStorage.setItem("jahresrechner", JSON.stringify({ fuel: fuel.value, total: total, qty: qty })); } catch (e) {}
    var r = $("result"); r.hidden = false;
    r.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
  }


  fuel.addEventListener("change", applyFuel);
  $("go").addEventListener("click", calculate);
  build();
})();
