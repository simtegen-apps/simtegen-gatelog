/* Gatelog — veřejná stránka QR štítku (web/stitek.html?k=KOD).
 * Bez přihlášení, jen čte /api/stitek. Data do stránky jdou přes textContent. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var t = function (klic, promenne) { return SimteGen.t(klic, promenne); };

  function prepni(co) {
    $("stitek-nacitani").hidden = co !== "nacitani";
    $("stitek-neznamy").hidden = co !== "neznamy";
    $("stitek-chyba").hidden = co !== "chyba";
    $("stitek-obsah").hidden = co !== "obsah";
  }

  function poTerminu(unix) {
    var dnes = new Date();
    dnes.setHours(0, 0, 0, 0);
    return Boolean(unix) && unix * 1000 < dnes.getTime();
  }

  function kod() {
    try {
      return (new URLSearchParams(location.search).get("k") || "").trim().toUpperCase();
    } catch (e) {
      return "";
    }
  }

  function vykresli(d) {
    var f = d.firma || {};
    $("stitek-vrata").hidden = !d.vrata;
    if (d.vrata) {
      var v = d.vrata;
      $("stitek-nazev").textContent = v.oznaceni;
      $("stitek-druh").textContent = t("druh." + v.druh);
      $("stitek-posledni").textContent = v.posledni_servis ? SimteGen.datum(v.posledni_servis, { rok: true }) : "—";
      $("stitek-vysledek").textContent = v.vysledek ? t("vysledek." + v.vysledek) : t("stitek.zadny_servis");
      var pristi = $("stitek-pristi");
      pristi.textContent = v.pristi_servis ? SimteGen.datum(v.pristi_servis, { rok: true }) : "—";
      pristi.className = "vpravo" + (v.po_terminu || poTerminu(v.pristi_servis) ? " dnes" : "");
      $("stitek-pristi-stav").textContent = v.po_terminu ? t("stitek.po_terminu") : "";
    }
    $("stitek-firma").textContent = f.nazev || t("stitek.firma_neuvedena");
    $("stitek-kontakt").textContent = [f.telefon, f.email].filter(Boolean).join(" · ");
    var zavolat = $("stitek-zavolat");
    zavolat.hidden = !f.telefon;
    if (f.telefon) zavolat.href = "tel:" + String(f.telefon).replace(/[^+0-9]/g, "");
    var napsat = $("stitek-napsat");
    napsat.hidden = !f.email || !d.vrata;
    if (f.email && d.vrata) {
      napsat.href = "mailto:" + encodeURIComponent(f.email) + "?subject="
        + encodeURIComponent(t("stitek.predmet", { oznaceni: d.vrata.oznaceni }));
    }
    prepni("obsah");
  }

  function nacti() {
    var k = kod();
    if (!/^[23456789A-HJ-NP-Z]{10}$/.test(k)) {
      prepni("neznamy");
      return;
    }
    prepni("nacitani");
    fetch("/api/stitek?k=" + encodeURIComponent(k), { credentials: "omit" }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (r.status === 404) { prepni("neznamy"); return; }
        if (!r.ok) {
          $("stitek-chyba-text").textContent = SimteGen.chyba(data, t("stitek.chyba"));
          prepni("chyba");
          return;
        }
        SimteGen.spojeno();
        vykresli(data);
      });
    }, function () {
      $("stitek-chyba-text").textContent = t("chyba.spojeni");
      prepni("chyba");
      SimteGen.offline(nacti);
    });
  }

  $("stitek-zpet").hidden = !/[?&]z=aplikace\b/.test(location.search);
  $("stitek-kontakt-odkaz").href = "kontakt.html?zaznam=" + encodeURIComponent(location.href);
  $("stitek-znovu").addEventListener("click", nacti);
  nacti();
})();
