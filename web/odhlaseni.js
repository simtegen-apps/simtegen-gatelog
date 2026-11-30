/* Gatelog — odhlášení příjemce připomínek (web/odhlaseni.html?t=OTISK).
 * Bez přihlášení. Odhlásí až klepnutí na tlačítko, ne otevření odkazu. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var t = function (klic, promenne) { return SimteGen.t(klic, promenne); };

  function token() {
    try {
      return (new URLSearchParams(location.search).get("t") || "").trim().toLowerCase();
    } catch (e) {
      return "";
    }
  }

  var otisk = token();
  if (!/^[0-9a-f]{64}$/.test(otisk)) {
    $("odhlaseni-obsah").hidden = true;
    $("odhlaseni-neplatny").hidden = false;
    return;
  }

  var tlacitko = $("odhlaseni-tlacitko");
  tlacitko.addEventListener("click", function () {
    var chyba = $("odhlaseni-chyba");
    chyba.hidden = true;
    tlacitko.disabled = true;
    fetch("/api/odhlaseni-pripominek?t=" + encodeURIComponent(otisk), { credentials: "omit", cache: "no-store" })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          tlacitko.disabled = false;
          if (r.status === 404) {
            $("odhlaseni-obsah").hidden = true;
            $("odhlaseni-neplatny").hidden = false;
            return;
          }
          if (!r.ok) {
            chyba.hidden = false;
            chyba.textContent = SimteGen.chyba(data, t("odhlaseni.chyba"));
            return;
          }
          SimteGen.spojeno();
          $("odhlaseni-obsah").hidden = true;
          $("odhlaseni-hotovo").hidden = false;
        });
      }, function () {
        tlacitko.disabled = false;
        chyba.hidden = false;
        chyba.textContent = t("chyba.spojeni");
      });
  });
})();
