/* Gatelog — kontaktní místo a oznámení nezákonného obsahu (web/kontakt.html).
 * Bez přihlášení a bez API: kontaktní e-mail se čte z konfigurace firmy
 * (kontakt_email v data-manifest.json, který vykresli_seo.py zapisuje do
 * JSON-LD v index.html). Oznámení složí e-mail oznamovatele na tu adresu
 * a ukáže shrnutí. Nic se neukládá. Data do stránky jdou přes textContent. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var t = function (klic) { return SimteGen.t(klic); };
  var form = $("kontakt-form");
  var adresa = "";
  var text = "";

  form.elements.zaznam.setAttribute("data-chyba", t("kontakt.chyba_zaznam"));
  form.elements.duvod.setAttribute("data-chyba", t("kontakt.chyba_duvod"));

  function predvypln() {
    try {
      form.elements.zaznam.value = (new URLSearchParams(location.search).get("zaznam") || "").trim().slice(0, 300);
    } catch (e) { /* bez předvyplnění */ }
  }

  function nacti() {
    $("kontakt-chyba").hidden = true;
    $("kontakt-nacitani").hidden = false;
    fetch("/", { cache: "no-cache", credentials: "omit" }).then(function (r) {
      return r.ok ? r.text() : "";
    }).then(function (html) {
      var ld = new DOMParser().parseFromString(html, "text/html").querySelector('script[type="application/ld+json"]');
      var email = "";
      try { email = String(((JSON.parse(ld.textContent) || {}).provider || {}).email || ""); } catch (e) { /* níž chyba */ }
      if (!/^[^\s@<>"?&]+@[^\s@<>"?&]+\.[a-z]{2,}$/i.test(email)) throw new Error("kontakt");
      adresa = email;
      var odkaz = $("kontakt-email");
      odkaz.textContent = email;
      odkaz.href = "mailto:" + email;
      odkaz.hidden = false;
      $("kontakt-nacitani").hidden = true;
      $("kontakt-odeslat").disabled = false;
      SimteGen.spojeno();
    }).catch(function (e) {
      $("kontakt-nacitani").hidden = true;
      $("kontakt-chyba").hidden = false;
      if (!(e && e.message === "kontakt")) SimteGen.offline(nacti);
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!adresa) return;
    var radky = [
      [t("kontakt.zaznam"), form.elements.zaznam.value.trim()],
      [t("kontakt.duvod"), form.elements.duvod.value.trim()],
      [t("kontakt.jmeno"), form.elements.jmeno.value.trim()],
      [t("kontakt.adresa"), form.elements.email.value.trim()],
      [t("kontakt.datum"), SimteGen.datum(Date.now(), { rok: true })]
    ];
    var predmet = t("kontakt.predmet");
    text = radky.map(function (r) { return r[0] + ": " + r[1]; }).join("\n\n") + "\n\n" + t("kontakt.prohlaseni");
    var seznam = $("kontakt-shrnuti");
    seznam.textContent = "";
    radky.forEach(function (r) {
      var li = document.createElement("li");
      li.className = "radek";
      var hlavni = document.createElement("span");
      hlavni.className = "hlavni";
      var popis = document.createElement("strong");
      popis.textContent = r[0];
      var hodnota = document.createElement("span");
      hodnota.textContent = r[1];
      hlavni.appendChild(popis);
      hlavni.appendChild(hodnota);
      li.appendChild(hlavni);
      seznam.appendChild(li);
    });
    form.hidden = true;
    $("kontakt-hotovo").hidden = false;
    location.href = "mailto:" + adresa + "?subject=" + encodeURIComponent(predmet) + "&body=" + encodeURIComponent(text);
  });

  $("kontakt-kopirovat").addEventListener("click", function () {
    function oznac() {
      var vyber = window.getSelection();
      var rozsah = document.createRange();
      rozsah.selectNodeContents($("kontakt-shrnuti"));
      vyber.removeAllRanges();
      vyber.addRange(rozsah);
    }
    if (!navigator.clipboard || !navigator.clipboard.writeText) return oznac();
    navigator.clipboard.writeText(t("kontakt.predmet") + "\n" + adresa + "\n\n" + text).then(function () {
      $("kontakt-kopirovat").textContent = t("kontakt.zkopirovano");
    }, oznac);
  });

  $("kontakt-nove").addEventListener("click", function () {
    form.reset();
    $("kontakt-kopirovat").textContent = t("kontakt.kopirovat");
    $("kontakt-hotovo").hidden = true;
    form.hidden = false;
    form.elements.zaznam.focus();
  });

  $("kontakt-znovu").addEventListener("click", nacti);
  predvypln();
  nacti();
})();
