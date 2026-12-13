(function () {
  var $ = function (id) { return document.getElementById(id); };
  function eur(v) { return v.toLocaleString("de-DE", { style: "currency", currency: "EUR" }); }
  function fmt(v, d) { return v.toLocaleString("de-DE", { maximumFractionDigits: d == null ? 1 : d }); }

  // Beispiel Super E10 bei 2,00 € pro Liter (Cent pro Liter, Stand 2026, gerundet)
  var TAX = {
    price: 200,
    parts: [
      { label: "Energiesteuer",  note: "feste Steuer pro Liter",            ct: 65.45, bg: "#347568", fg: "#fff" },
      { label: "CO₂-Preis",      note: "nationaler Emissionshandel (ca.)", ct: 15.7,  bg: "#7fb0a3", fg: "#fff" },
      { label: "Mehrwertsteuer", note: "19 % auf den ganzen Preis",         ct: null,  bg: "#b9d6cd", fg: "#202d37" },
      { label: "Einkauf, Transport, Vertrieb und Marge", note: "Rohöl, Raffinerie, Tankstelle, Gewinn", ct: null, bg: "#e6efec", fg: "#202d37" }
    ]
  };
  // Für den persönlichen Satz: Energiesteuer und CO₂-Preis in Cent pro Liter
  var RATES = { e10: { es: 65.45, co2: 15.7 }, diesel: { es: 47.04, co2: 17.0 } };

  var p = TAX.parts, price = TAX.price;
  p[2].ct = price / 1.19 * 0.19;
  p[3].ct = price - p[0].ct - p[1].ct - p[2].ct;
  var taxCt = p[0].ct + p[1].ct + p[2].ct;
  var bar = $("taxbar"), leg = $("taxlegend"), desc = [];
  p.forEach(function (x) {
    var pct = x.ct / price * 100;
    var seg = document.createElement("div");
    seg.className = "seg";
    seg.style.cssText = "width:" + pct + "%;background:" + x.bg + ";color:" + x.fg;
    seg.textContent = fmt(pct, 0) + " %";
    bar.appendChild(seg);
    var li = document.createElement("li");
    li.innerHTML = '<i style="background:' + x.bg + '"></i><span>' + x.label + '<small>' + x.note + '</small></span><b>' + fmt(x.ct, 1) + ' ct</b>';
    leg.appendChild(li);
    desc.push(x.label + " " + fmt(pct, 0) + " Prozent");
  });
  bar.setAttribute("role", "img");
  bar.setAttribute("aria-label", "Aufteilung von 2 Euro pro Liter Super E10: " + desc.join(", "));
  $("tax-share").textContent = fmt(taxCt / price * 100, 0) + " %";

  // Persönlicher Satz, falls im Jahresrechner schon berechnet wurde (nur Super E10 und Diesel)
  try {
    var s = JSON.parse(sessionStorage.getItem("jahresrechner") || "null");
    if (s && RATES[s.fuel] && s.qty > 0 && s.total > 0) {
      var r = RATES[s.fuel], pCt = s.total / s.qty * 100;
      var share = Math.max(0, Math.min(1, (r.es + r.co2 + pCt / 1.19 * 0.19) / pCt));
      var el = $("tax-personal");
      el.textContent = "Bei deinem Durchschnittspreis von " + fmt(pCt / 100, 2) + " € pro Liter gehen etwa " + fmt(share * 100, 0) +
        " % an den Staat. Von deinen " + eur(s.total) + " Jahreskosten sind das rund " + eur(s.total * share) + " Steuern und Abgaben.";
      el.hidden = false;
    }
  } catch (e) {}
})();
