/* Gatelog — logika aplikace (web/index.html).
 *
 * Obrazovky přepíná window.ukaz(id); cesta v adrese (#terminy, #vrata,
 * #vrata/12, #servis/12, #protokol/34, #ucet) říká, co načíst. Kdo je
 * přihlášený, říká jen SimteGen.kdoJsem() — výpadek signálu nikoho
 * neodhlásí. Texty jsou ve web/texty.js (česky a anglicky), čísla a data
 * píše simtegen.js. Data do stránky jdou jen přes textContent. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var t = function (klic, promenne) { return SimteGen.t(klic, promenne); };

  var BODY = ["mechanika", "vedeni", "pohon", "sila", "fotobunky", "odblokovani", "vystraha", "ovladani"];
  var SEKCE = {
    "obrazovka-terminy": "terminy", "obrazovka-vrata": "vrata", "obrazovka-detail": "vrata",
    "obrazovka-servis": "vrata", "obrazovka-protokol": "vrata", "obrazovka-ucet": "ucet",
  };
  var NADPISY = {
    "obrazovka-terminy": "terminy-nadpis", "obrazovka-vrata": "vrata-nadpis", "obrazovka-detail": "detail-nazev",
    "obrazovka-servis": "servis-nadpis", "obrazovka-protokol": "protokol-nadpis", "obrazovka-ucet": "ucet-nadpis",
  };

  var stav = {
    prihlasen: false, ja: null, terminy: null, vrata: null, klienti: [], detail: null, vybrana: null,
    servisVrata: null, protokol: null, protokolData: null, firma: null, rozbalene: {}, technik: "",
  };

  /* ── Pomůcky ─────────────────────────────────────────────────────── */

  function prvek(tag, trida, text) {
    var el = document.createElement(tag);
    if (trida) el.className = trida;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function bezDiakritiky(s) {
    // Combining marks dropped: "lipova" finds "Lipová".
    return String(s || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  }

  function dnesIso() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  // A day stored as unix seconds at noon UTC → the value of <input type=date>.
  function isoZDne(unix) {
    if (!unix) return "";
    var d = new Date(unix * 1000);
    return d.getUTCFullYear() + "-" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "-" + ("0" + d.getUTCDate()).slice(-2);
  }

  function poTerminu(unix) {
    var dnes = new Date();
    dnes.setHours(0, 0, 0, 0);
    return Boolean(unix) && unix * 1000 < dnes.getTime();
  }

  // Red is only for what is overdue (.dnes in styl.css is the product's blue).
  function oznacPoTerminu(el, unix) {
    var po = poTerminu(unix);
    el.style.color = po ? "var(--barva-chyba)" : "";
    el.style.fontWeight = po ? "700" : "";
    return el;
  }

  // styl.css cuts a name in a row with "…"; a client or a gate must be read whole.
  function celyNazev(text) {
    var el = prvek("strong", "", text);
    el.style.whiteSpace = "normal";
    el.style.overflowWrap = "anywhere";
    return el;
  }

  function stejnyDen(unix) {
    var a = new Date(unix * 1000), b = new Date();
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function toast(text) {
    var el = prvek("div", "toast", text);
    el.setAttribute("role", "status");
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4500);
  }

  function api(cesta, metoda, telo) {
    var nastaveni = { method: metoda || "GET", credentials: "same-origin", headers: {} };
    if (telo !== undefined) {
      nastaveni.headers["Content-Type"] = "application/json";
      nastaveni.body = JSON.stringify(telo);
    }
    return fetch(cesta, nastaveni).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (r.status === 401 && stav.prihlasen) {
          stav.prihlasen = false;
          obnov();
        }
        return { ok: r.ok, status: r.status, data: data || {} };
      });
    }, function () {
      return { ok: false, status: 0, data: {} };
    });
  }

  function textChyby(v, zaloha) {
    if (v.status === 0) return t("chyba.spojeni");
    if (v.status === 402) return t("chyba.predplatne");
    return SimteGen.chyba(v.data, zaloha);
  }

  function nespojeno(v) {
    if (v.status === 0 || v.status >= 500) SimteGen.offline(prejdi);
  }

  function odesila(tlacitko) {
    return tlacitko.hasAttribute("aria-busy");
  }
  // One tap = one record: on a slow network a second tap would create it
  // again. Locks the button until the answer; returns the unlock, or null
  // when the button is already sending.
  function zamkni(tlacitko) {
    if (odesila(tlacitko)) return null;
    var melFokus = document.activeElement === tlacitko;
    tlacitko.disabled = true;
    tlacitko.setAttribute("aria-busy", "true");
    return function () {
      tlacitko.disabled = false;
      tlacitko.removeAttribute("aria-busy");
      // A disabled button loses the focus; give it back unless it moved on.
      if (melFokus && document.activeElement === document.body) tlacitko.focus();
    };
  }
  function zamkniFormular(form) {
    return zamkni(form.querySelector('[type="submit"]'));
  }

  // On a phone the panel lies over the menu at the bottom: the menu goes while
  // it is open, so no item stays there covered. The tablet's side menu stays.
  // The page behind is inert, and the clients' "Upravit" links go too: next to
  // the form they looked like a way to the client, but the backdrop took the tap.
  var panelOtevren = false;
  function ukazUpravitKlienta() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-klient]"), function (a) {
      a.style.visibility = panelOtevren ? "hidden" : "";
    });
  }
  function otevriPanel(id) {
    var menu = $("navigace");
    var predtim = document.activeElement;
    var pod = [menu, document.querySelector(".obrazovka.aktivni")].filter(Boolean);
    var panel = SimteGen.panel($(id), { priZavreni: function () {
      menu.style.visibility = "";
      pod.forEach(function (el) { el.inert = false; });
      panelOtevren = false;
      ukazUpravitKlienta();
      // simtegen.js returns the focus first, while the page is still inert.
      if (predtim && predtim.isConnected && document.activeElement === document.body) predtim.focus();
    } });
    if (window.matchMedia("(max-width: 767px)").matches) menu.style.visibility = "hidden";
    pod.forEach(function (el) { el.inert = true; });
    panelOtevren = true;
    ukazUpravitKlienta();
    return panel;
  }

  function zavriPanel(el) {
    var panel = el && el.closest ? el.closest(".panel") : null;
    if (panel && panel.sgPanel) panel.sgPanel.zavri();
  }

  /* ── Obrazovky a cesta v adrese ──────────────────────────────────── */

  function ukaz(id, fokus) {
    Array.prototype.forEach.call(document.querySelectorAll(".obrazovka"), function (o) {
      o.classList.toggle("aktivni", o.id === id);
    });
    var vAplikaci = Boolean(SEKCE[id]);
    $("navigace").hidden = !vAplikaci;
    // The footer (legal links) belongs to the landing screen and the account.
    $("paticka").hidden = !(id === "obrazovka-prihlaseni" || id === "obrazovka-ucet");
    Array.prototype.forEach.call(document.querySelectorAll("#navigace [data-sekce]"), function (a) {
      if (a.getAttribute("data-sekce") === SEKCE[id]) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (fokus) {
      window.scrollTo(0, 0);
      var nadpis = $(NADPISY[id]);
      if (nadpis) {
        try { nadpis.focus({ preventScroll: true }); } catch (e) { nadpis.focus(); }
      }
    }
  }

  // The template's way in from outside (payment bar, checks): show the
  // screen, and when signed in, fill it.
  window.ukaz = function (id) {
    ukaz(id);
    if (!stav.prihlasen) return;
    if (id === "obrazovka-terminy") nactiTerminy();
    else if (id === "obrazovka-vrata") nactiVrata();
    else if (id === "obrazovka-detail") {
      var prvni = stav.vybrana || (stav.vrata && stav.vrata[0] && stav.vrata[0].id);
      if (prvni) nactiDetail(prvni);
      else nactiVrata().then(function () { if (stav.vrata && stav.vrata[0]) nactiDetail(stav.vrata[0].id); });
    } else if (id === "obrazovka-servis") {
      // Without a chosen gate there is nothing to log a service for: the
      // gate last opened, else the list of gates.
      var vrata = stav.servisVrata || stav.vybrana;
      if (vrata) otevriServis(vrata);
      else jdi("#vrata");
    } else if (id === "obrazovka-protokol") {
      var servis = stav.protokol || (stav.detail && stav.detail.servisy[0] && stav.detail.servisy[0].id);
      if (servis) nactiProtokol(servis);
      else jdi("#vrata");
    } else if (id === "obrazovka-ucet") nactiUcet();
  };

  function cesta() {
    var casti = location.hash.replace(/^#/, "").split("/");
    var id = Number(casti[1]);
    return { sekce: casti[0] || "terminy", id: Number.isInteger(id) && id > 0 ? id : null };
  }

  var prvniCesta = true;
  function prejdi() {
    if (!stav.prihlasen) return;
    var c = cesta();
    var fokus = !prvniCesta;
    prvniCesta = false;
    if (c.sekce === "vrata" && c.id) { ukaz("obrazovka-detail", fokus); nactiDetail(c.id); }
    else if (c.sekce === "vrata") { ukaz("obrazovka-vrata", fokus); nactiVrata(); }
    else if (c.sekce === "servis" && c.id) { ukaz("obrazovka-servis", fokus); otevriServis(c.id); }
    else if (c.sekce === "protokol" && c.id) { ukaz("obrazovka-protokol", fokus); nactiProtokol(c.id); }
    else if (c.sekce === "ucet") { ukaz("obrazovka-ucet", fokus); nactiUcet(); }
    else { ukaz("obrazovka-terminy", fokus); nactiTerminy(); }
  }
  window.addEventListener("hashchange", prejdi);

  function jdi(hash) {
    if (location.hash === hash) prejdi();
    else location.hash = hash;
  }

  /* ── Přihlášení ──────────────────────────────────────────────────── */

  var navstevaZapocitana = false;
  function zapoctiNavstevu() {
    // Anonymous tally of landing views — only without a session, once per load.
    if (navstevaZapocitana) return;
    navstevaZapocitana = true;
    // POST /api/navsteva {stranka: "uvod"} — the address is on the landing
    // screen in index.html (data-navsteva), the call is here.
    var adresa = $("obrazovka-prihlaseni").getAttribute("data-navsteva") || "/api/navsteva";
    api(adresa, "POST", { stranka: "uvod" });
  }

  function obnov() {
    return SimteGen.kdoJsem().then(function (k) {
      if (k.stav === "offline") {
        SimteGen.offline(obnov);
        return;
      }
      SimteGen.spojeno();
      if (k.stav === "prihlasen") {
        stav.prihlasen = true;
        stav.ja = k.ja;
        $("ucet-email").textContent = k.ja.email || "";
        ukazPredplatne(k.ja.predplatne);
        nactiFirmu();
        prejdi();
      } else {
        stav.prihlasen = false;
        ukaz("obrazovka-prihlaseni");
        zapoctiNavstevu();
      }
    });
  }

  var formPrihlaseni = $("form-prihlaseni");
  formPrihlaseni.addEventListener("submit", function (e) {
    e.preventDefault();
    var zprava = $("prihlaseni-zprava");
    zprava.className = "zprava";
    zprava.textContent = t("uvod.odesilam");
    $("poslat-odkaz").disabled = true;
    api("/api/prihlaseni", "POST", { email: $("email").value.trim(), jazyk: SimteGen.jazyk() }).then(function (v) {
      $("poslat-odkaz").disabled = false;
      if (!v.ok) {
        zprava.className = "zprava chyba";
        zprava.textContent = v.status === 0 ? t("chyba.spojeni") : SimteGen.chyba(v.data, t("uvod.chyba"));
        return;
      }
      if (v.data.odkaz) {
        // Development deployments hand the link back instead of e-mailing it.
        zprava.textContent = "";
        var a = prvek("a", "", t("uvod.vyvoj"));
        a.href = v.data.odkaz;
        zprava.appendChild(a);
        return;
      }
      zprava.textContent = t("uvod.odeslano");
    });
  });

  /* ── Termíny ─────────────────────────────────────────────────────── */

  function prepniTerminy(co) {
    $("terminy-nacitani").hidden = co !== "nacitani";
    $("terminy-chyba").hidden = co !== "chyba";
    $("terminy-prazdne").hidden = co !== "prazdne";
    $("terminy-obsah").hidden = co !== "obsah";
  }

  function nactiTerminy() {
    if (!stav.terminy) prepniTerminy("nacitani");
    return api("/api/terminy").then(function (v) {
      if (!v.ok) {
        nespojeno(v);
        if (!stav.terminy) {
          $("terminy-chyba").textContent = textChyby(v, t("terminy.chyba"));
          prepniTerminy("chyba");
        }
        return;
      }
      SimteGen.spojeno();
      stav.terminy = v.data;
      vykresliTerminy();
    });
  }

  // Only what is out of the ordinary; "" = a gate waiting for its reminder.
  function textStavu(r) {
    if (r.pripomenuto) {
      return stejnyDen(r.pripomenuto) ? t("stav.pripomenuto_dnes")
        : t("stav.pripomenuto", { datum: SimteGen.datum(r.pripomenuto) });
    }
    if (!r.ma_email) return t("stav.bez_emailu");
    return r.lze_poslat ? "" : t("stav.vypnuto");
  }

  function odkazZavolat(r) {
    if (r.ma_email || r.pripomenuto || !r.telefon) return null;
    var a = prvek("a", "", t("terminy.zavolat"));
    a.href = "tel:" + String(r.telefon).replace(/[^+0-9]/g, "");
    return a;
  }

  function radekTerminu(r) {
    var li = prvek("li", "radek");
    var a = prvek("a", "hlavni");
    a.href = "#vrata/" + r.vrata_id;
    a.style.textDecoration = "none";
    a.appendChild(celyNazev(r.klient));
    a.appendChild(prvek("span", "", r.oznaceni));
    var vyjimka = textStavu(r);
    if (vyjimka) a.appendChild(prvek("span", "", vyjimka));
    li.appendChild(a);
    li.appendChild(oznacPoTerminu(prvek("span", "vpravo", SimteGen.datum(r.pristi_servis, { dny: true })),
      r.pristi_servis));
    var zavolat = odkazZavolat(r);
    if (zavolat) li.appendChild(zavolat);
    return li;
  }

  function radekTabulky(r, seStavem) {
    var tr = prvek("tr");
    // Client and gate in one cell (client bold, gate under it): three
    // columns fit the tablet's narrower table without breaking every word.
    var td = prvek("td");
    var a = prvek("a");
    a.href = "#vrata/" + r.vrata_id;
    a.appendChild(prvek("strong", "", r.klient));
    td.appendChild(a);
    td.appendChild(prvek("div", "popisek", r.oznaceni));
    tr.appendChild(td);
    tr.appendChild(oznacPoTerminu(prvek("td", "", SimteGen.datum(r.pristi_servis, { dny: true })), r.pristi_servis));
    if (!seStavem) return tr;
    var stavBunka = prvek("td", "", textStavu(r));
    var zavolat = odkazZavolat(r);
    if (zavolat) {
      stavBunka.appendChild(document.createTextNode(" · "));
      stavBunka.appendChild(zavolat);
    }
    tr.appendChild(stavBunka);
    return tr;
  }

  // The first five rows, all of them after "Vše →" ([data-vse=klic]).
  function prvnichPet(klic, radky) {
    var vse = Boolean(stav.rozbalene[klic]);
    var odkaz = document.querySelector('[data-vse="' + klic + '"]');
    odkaz.hidden = radky.length <= 5;
    odkaz.textContent = vse ? t("mene") : t("vse");
    return vse ? radky : radky.slice(0, 5);
  }

  function vykresliSekci(klic, radky) {
    $("sekce-" + klic).hidden = !radky.length;
    var zobraz = prvnichPet(klic, radky);
    $("seznam-" + klic).replaceChildren.apply($("seznam-" + klic), zobraz.map(radekTerminu));
    // The status column only when a row on screen has something to say in it.
    var tabulka = $("tabulka-" + klic);
    var seStavem = zobraz.some(textStavu);
    tabulka.parentNode.querySelector("th:last-child").hidden = !seStavem;
    tabulka.replaceChildren.apply(tabulka, zobraz.map(function (r) { return radekTabulky(r, seStavem); }));
  }

  function vykresliTerminy() {
    var d = stav.terminy;
    if (!d) return;
    if (!d.pruvodce.vrata) {
      prepniTerminy("prazdne");
      var hotove = [];
      if (d.pruvodce.firma) hotove.push("firma");
      if (d.pruvodce.servis) hotove.push("servis");
      SimteGen.pruvodce(document.querySelector("#terminy-prazdne [data-pruvodce]"), hotove);
      return;
    }
    prepniTerminy("obsah");
    // The number and its label sit twice: on top on a phone, in the side
    // column on a tablet and notebook (only one is ever shown).
    Array.prototype.forEach.call(document.querySelectorAll("[data-terminy-cislo]"), function (el) {
      el.textContent = SimteGen.cislo(d.k_pripomenuti);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-terminy-cislo-popis]"), function (el) {
      el.textContent = t("terminy.cislo_popis", { n: d.k_pripomenuti });
    });
    vykresliSekci("po", d.po_terminu);
    vykresliSekci("tento", d.tento_mesic);
    vykresliSekci("pristi", d.pristi_mesic);
    $("terminy-zadne").hidden = d.po_terminu.length + d.tento_mesic.length + d.pristi_mesic.length > 0;
    var denik = $("denik-pripominek");
    denik.replaceChildren();
    if (!d.posledni_pripominky.length) {
      var li = prvek("li", "radek");
      li.appendChild(prvek("span", "hlavni", t("terminy.zadne_odeslane")));
      denik.appendChild(li);
    }
    d.posledni_pripominky.forEach(function (p) {
      var li = prvek("li", "radek");
      var hlavni = prvek("span", "hlavni");
      hlavni.appendChild(prvek("strong", "", p.klient));
      hlavni.appendChild(prvek("span", "", SimteGen.pocet(p.vrat, "vrata_pocet")));
      li.appendChild(hlavni);
      var cas = prvek("time", "vpravo", SimteGen.datum(p.odeslano, { dny: true }));
      cas.dateTime = new Date(p.odeslano * 1000).toISOString();
      li.appendChild(cas);
      denik.appendChild(li);
    });
  }

  var panelPripominek = null;
  var pripominkaVrat = null; // one gate's reminder (its detail), null = everyone who is due

  // The company details before the panel may ask for them: an empty form
  // saved over details that only failed to load would erase them.
  function overFirmu() {
    return stav.firma ? Promise.resolve({ ok: true }) : nactiFirmu();
  }

  function textNenacteneFirmy(v) {
    return v.ok ? "" : textChyby(v, t("pripominky.firma_nenactena"));
  }

  // radky = [[client, what is on the right]], emailu = how many e-mails would
  // go, chyba = why the company could not be loaded ("" = it is known).
  function ukazPanelPripominek(vrataId, radky, info, emailu, chybiFirma, chyba) {
    pripominkaVrat = vrataId;
    $("pp-nadpis").textContent = t(vrataId ? "pripominky.jedna" : "pripominky.titulek");
    $("pp-jednomu").hidden = Boolean(vrataId) || emailu < 2;
    var seznam = $("pp-seznam");
    seznam.replaceChildren.apply(seznam, radky.map(function (r) {
      var li = prvek("li", "radek");
      var hlavni = prvek("span", "hlavni");
      hlavni.appendChild(prvek("strong", "", r[0]));
      li.appendChild(hlavni);
      li.appendChild(prvek("span", "vpravo", r[1]));
      return li;
    }));
    $("pp-info").textContent = info;
    $("pp-chyba").hidden = !chyba;
    $("pp-chyba").textContent = chyba;
    ukazFirmuVPanelu(chybiFirma && !chyba);
    var odeslat = $("pp-odeslat");
    odeslat.hidden = !emailu || Boolean(chyba);
    odeslat.disabled = odesila(odeslat);
    odeslat.textContent = t("pripominky.odeslat_n", { n: emailu });
    panelPripominek = otevriPanel("panel-pripominky");
  }

  function otevriPripominky() {
    var d = stav.terminy;
    if (!d) return;
    var k = d.k_odeslani;
    var info = [];
    if (!k.emailu) info.push(t("pripominky.nic"));
    else if (k.bez_odeslani) info.push(t("pripominky.bez_odeslani"));
    if (d.bez_emailu) info.push(t("pripominky.bez_emailu", { pocet: SimteGen.pocet(d.bez_emailu, "vrata_pocet") }));
    // Nobody signs what no e-mail carries (sample data): no company needed.
    var chybiFirma = !k.bez_odeslani && !d.pruvodce.firma;
    (chybiFirma ? overFirmu() : Promise.resolve({ ok: true })).then(function (v) {
      if (!stav.prihlasen) return;
      ukazPanelPripominek(null, k.klienti.map(function (c) {
        return [c.nazev, SimteGen.pocet(c.vrat, "vrata_pocet")];
      }), info.join(" "), k.emailu, chybiFirma, textNenacteneFirmy(v));
    });
  }

  // Why this gate's reminder cannot go now; "" = it can.
  function procNejdePripomenout(v) {
    if (v.lze_poslat) return "";
    if (!v.pristi_servis) return t("vrata.bez_terminu");
    var termin = SimteGen.datum(v.pristi_servis, { rok: true });
    if (v.pripomenuto) {
      return t("pripominky.uz_odesla", { termin: termin, kdy: SimteGen.datum(v.pripomenuto, { rok: true }) });
    }
    if (!v.klient.email) return t("pripominky.klient_bez_emailu");
    if (Number(v.klient.posilat_pripominky) !== 1) return t("stav.vypnuto");
    // Too early: the server sends from the first day of the month before (hraniceTerminu).
    var d = new Date(v.pristi_servis * 1000);
    return t("pripominky.brzy", {
      datum: SimteGen.datum(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1, 12) / 1000, { rok: true }),
    });
  }

  $("detail-pripomenout").addEventListener("click", function () {
    if (!stav.detail) return;
    var v = stav.detail.vrata;
    var proc = procNejdePripomenout(v);
    var podepise = !proc && !v.bez_odeslani;
    // The firm may still be on its way (a gate opened straight from a link).
    (podepise ? overFirmu() : Promise.resolve({ ok: true })).then(function (r) {
      if (!stav.prihlasen || !stav.detail || stav.detail.vrata.id !== v.id) return;
      var f = stav.firma || {};
      ukazPanelPripominek(v.id, [[v.klient.nazev, v.oznaceni]],
        proc || (v.bez_odeslani ? t("pripominky.bez_odeslani") : ""), proc ? 0 : 1,
        podepise && !(f.nazev && f.telefon), textNenacteneFirmy(r));
    });
  });

  // Missing company details are filled in right here and the reminders go
  // in the same tap — no detour to Account (personas got stuck there).
  var formPanelFirma = $("pp-firma");
  var fPanelFirma = SimteGen.formular(formPanelFirma);
  function ukazFirmuVPanelu(ukazat) {
    formPanelFirma.hidden = !ukazat;
    if (!ukazat) return;
    var f = stav.firma || {};
    // The demo account (functions/api/ukazka.js; ukazka@example.cz in the
    // local checks) has no company of its own, so it gets an invented one.
    // Never a customer's account: sending saves these fields as the company.
    var ukazka = /^ukazka[^@]*@(ukazka\.invalid|example\.cz)$/.test(stav.ja.email || "");
    var el = formPanelFirma.elements;
    if (!el.nazev.value) el.nazev.value = f.nazev || (ukazka ? t("pripominky.ukazka_firma") : "");
    if (!el.telefon.value) el.telefon.value = f.telefon || (ukazka ? "+420 600 000 001" : "");
  }

  function ulozFirmuZPanelu() {
    if (formPanelFirma.hidden) return Promise.resolve(true);
    if (!fPanelFirma.kontroluj()) return Promise.resolve(false);
    var el = formPanelFirma.elements;
    var stara = stav.firma || {};
    return api("/api/firma", "PUT", {
      nazev: el.nazev.value, telefon: el.telefon.value, email_odpovedi: stara.email_odpovedi || "",
    }).then(function (v) {
      if (!v.ok) {
        var pole = { firma_nazev: "nazev", telefon_neplatny: "telefon" }[v.data.kod];
        if (pole) fPanelFirma.chyba(pole, SimteGen.chyba(v.data, t("ucet.firma_chyba")));
        else {
          $("pp-chyba").hidden = false;
          $("pp-chyba").textContent = textChyby(v, t("ucet.firma_chyba"));
        }
        return false;
      }
      fPanelFirma.hotovo();
      stav.firma = v.data.firma;
      if (stav.terminy) stav.terminy.pruvodce.firma = true;
      formPanelFirma.hidden = true;
      // The Account form shows the same details next time.
      formFirma.elements.nazev.value = v.data.firma.nazev || "";
      formFirma.elements.telefon.value = v.data.firma.telefon || "";
      ukazFirmu();
      return true;
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-odeslat-pripominky]"), function (b) {
    b.addEventListener("click", otevriPripominky);
  });
  formPanelFirma.addEventListener("submit", function (e) {
    e.preventDefault();
    $("pp-odeslat").click();
  });
  $("pp-odeslat").addEventListener("click", function () {
    var tlacitko = $("pp-odeslat");
    var vrataId = pripominkaVrat;
    var odemkni = zamkni(tlacitko);
    if (!odemkni) return;
    $("pp-chyba").hidden = true;
    ulozFirmuZPanelu().then(function (ulozeno) {
      if (!ulozeno) {
        odemkni();
        return null;
      }
      tlacitko.textContent = t("pripominky.odesilam");
      return api("/api/pripominky", "POST", vrataId ? { vrata_ids: [vrataId] } : {});
    }).then(function (v) {
      if (!v) return;
      odemkni();
      if (!v.ok) {
        tlacitko.textContent = t(pripominkaVrat ? "pripominky.jedna" : "pripominky.odeslat");
        $("pp-chyba").hidden = false;
        $("pp-chyba").textContent = textChyby(v, t("pripominky.chyba"));
        if (v.data.kod === "firma_chybi") {
          overFirmu().then(function (r) {
            if (r.ok) ukazFirmuVPanelu(true);
            else $("pp-chyba").textContent = textNenacteneFirmy(r);
          });
        }
        return;
      }
      if (panelPripominek) panelPripominek.zavri();
      var zprava = t("pripominky.odeslano", { n: v.data.odeslano });
      if (v.data.odhlaseno) {
        zprava += " " + t("pripominky.odhlaseno", { pocet: SimteGen.pocet(v.data.odhlaseno, "vrata_pocet") });
      }
      // Stopped part-way by a daily limit: say which, the rest goes tomorrow.
      if (v.data.omezeno) zprava += " " + SimteGen.chyba({ kod: v.data.omezeno }, "");
      toast(zprava);
      if (vrataId) nactiDetail(vrataId);
      else nactiTerminy();
    });
  });

  /* ── Vrata (seznam) ──────────────────────────────────────────────── */

  function nactiVrata() {
    if (!stav.vrata) prepniVrata("nacitani");
    return api("/api/vrata").then(function (v) {
      if (!v.ok) {
        nespojeno(v);
        if (!stav.vrata) {
          $("vrata-chyba").textContent = textChyby(v, t("vrata.chyba"));
          prepniVrata("chyba");
        }
        return;
      }
      SimteGen.spojeno();
      stav.vrata = v.data.vrata;
      stav.klienti = v.data.klienti;
      vykresliVrata();
    });
  }

  function prepniVrata(co) {
    $("vrata-nacitani").hidden = co !== "nacitani";
    $("vrata-chyba").hidden = co !== "chyba";
    $("vrata-prazdne").hidden = co !== "prazdne";
    $("vrata-seznam").hidden = co !== "obsah";
    $("vrata-lista").hidden = co !== "obsah";
    // Nothing to search in an empty book: the way on is the buttons below.
    $("vrata-hledani").hidden = co === "prazdne";
    if (co !== "obsah") $("vrata-nic").hidden = $("vrata-pocet").hidden = true;
  }

  function vykresliVrata() {
    if (!stav.vrata) return;
    if (!stav.vrata.length && !stav.klienti.length) {
      prepniVrata("prazdne");
    } else {
      prepniVrata("obsah");
      var pocet = vykresliSeznam($("vrata-seznam"), $("hledat").value, null);
      $("vrata-nic").hidden = pocet.klientu > 0 || !$("hledat").value.trim();
      // How many are listed: after a search it shows at once that a client
      // or a gate is there only once.
      $("vrata-pocet").hidden = !pocet.klientu;
      $("vrata-pocet").textContent = SimteGen.pocet(pocet.klientu, "klient_pocet") + " · " +
        SimteGen.pocet(pocet.vrat, "vrata_pocet");
    }
    vykresliSeznam($("detail-seznam"), "", stav.vybrana);
  }

  // The gates grouped by client into `kontejner`; returns how many clients
  // and gates are listed.
  function vykresliSeznam(kontejner, filtr, vybrana) {
    var pocet = { klientu: 0, vrat: 0 };
    kontejner.replaceChildren();
    if (!stav.vrata) return pocet;
    var f = bezDiakritiky(filtr).trim();
    var skupiny = [];
    var podle = {};
    stav.klienti.forEach(function (k) {
      podle[k.id] = { klient: k, vrata: [] };
      skupiny.push(podle[k.id]);
    });
    stav.vrata.forEach(function (v) { if (podle[v.klient_id]) podle[v.klient_id].vrata.push(v); });
    skupiny.forEach(function (s) {
      var vrata = s.vrata.filter(function (v) {
        return !f || bezDiakritiky([s.klient.nazev, v.oznaceni, v.adresa, v.vyrobce_pohonu, v.model_pohonu]
          .join(" ")).indexOf(f) >= 0;
      });
      // A client without gates is found by name.
      if (f && !vrata.length && bezDiakritiky(s.klient.nazev).indexOf(f) < 0) return;
      pocet.klientu += 1;
      pocet.vrat += vrata.length;
      var sekce = prvek("section", "sloupec");
      var titulek = prvek("div", "sekce-titulek");
      titulek.appendChild(prvek("span", "", s.klient.nazev));
      var upravit = prvek("a", "", t("vrata.upravit_klienta"));
      upravit.href = "#vrata";
      upravit.setAttribute("data-klient", String(s.klient.id));
      upravit.setAttribute("aria-label", t("vrata.upravit_klienta_aria", { nazev: s.klient.nazev }));
      if (panelOtevren) upravit.style.visibility = "hidden";
      titulek.appendChild(upravit);
      sekce.appendChild(titulek);
      var ul = prvek("ul", "seznam");
      if (!vrata.length) {
        var li = prvek("li", "radek");
        li.appendChild(prvek("span", "hlavni", t("vrata.klient_bez_vrat")));
        ul.appendChild(li);
      }
      vrata.forEach(function (v) {
        var li = prvek("li");
        var a = prvek("a", "radek");
        a.href = "#vrata/" + v.id;
        if (v.id === vybrana) a.setAttribute("aria-current", "true");
        var hlavni = prvek("span", "hlavni");
        hlavni.appendChild(celyNazev(v.oznaceni));
        // The drive tells more than the type; the type is in the gate's detail.
        var pohon = [v.vyrobce_pohonu, v.model_pohonu].filter(Boolean).join(" ");
        hlavni.appendChild(pohon ? prvek("span", "rozmer", pohon) : prvek("span", "", t("druh." + v.druh)));
        a.appendChild(hlavni);
        a.appendChild(oznacPoTerminu(prvek("span", "vpravo",
          v.pristi_servis ? SimteGen.datum(v.pristi_servis) : t("vrata.bez_terminu")), v.pristi_servis));
        li.appendChild(a);
        ul.appendChild(li);
      });
      sekce.appendChild(ul);
      kontejner.appendChild(sekce);
    });
    return pocet;
  }

  $("hledat").addEventListener("input", vykresliVrata);

  /* ── Klient (panel) ──────────────────────────────────────────────── */

  var formKlient = $("form-klient");
  var fKlient = SimteGen.formular(formKlient);
  var klientId = null;
  var panelKlient = null;

  // id = an existing client to edit; null = a new client (Vrata → Přidat
  // klienta), after which the gate form opens with that client chosen.
  function otevriKlienta(id) {
    var k = id ? stav.klienti.filter(function (x) { return x.id === id; })[0] : {};
    if (!k) return;
    klientId = id;
    fKlient.hotovo();
    formKlient.elements.nazev.value = k.nazev || "";
    formKlient.elements.email.value = k.email || "";
    formKlient.elements.telefon.value = k.telefon || "";
    formKlient.elements.posilat_pripominky.checked = id ? Number(k.posilat_pripominky) === 1 : true;
    formKlient.elements.jazyk.value = id ? (k.jazyk === "en" ? "en" : "cs") : SimteGen.jazyk();
    $("pk-chyba").hidden = true;
    $("pk-nadpis").textContent = t(id ? "klient.titulek" : "klient.pridat");
    $("pk-vice").hidden = !id;
    $("pk-vice").open = false;
    panelKlient = otevriPanel("panel-klient");
  }

  var POLE_KLIENTA = { klient_nazev: "nazev", email_neplatny: "email", telefon_neplatny: "telefon" };
  formKlient.addEventListener("submit", function (e) {
    e.preventDefault();
    var el = formKlient.elements;
    var novy = !klientId;
    var odemkni = zamkniFormular(formKlient);
    if (!odemkni) return;
    api(novy ? "/api/klienti" : "/api/klienti/" + klientId, novy ? "POST" : "PUT", {
      nazev: el.nazev.value, email: el.email.value, telefon: el.telefon.value,
      posilat_pripominky: el.posilat_pripominky.checked, jazyk: el.jazyk.value,
    }).then(function (v) {
      odemkni();
      if (!v.ok) {
        var pole = POLE_KLIENTA[v.data.kod];
        if (pole) { fKlient.chyba(pole, SimteGen.chyba(v.data, t("klient.chyba"))); return; }
        $("pk-chyba").hidden = false;
        $("pk-chyba").textContent = textChyby(v, t("klient.chyba"));
        return;
      }
      fKlient.hotovo();
      if (panelKlient) panelKlient.zavri();
      toast(t("klient.ulozeno"));
      if (novy) {
        // The next step of the work: the client's first gate.
        stav.vrata = null;
        nactiVrata().then(function () { otevriPanelVrata(null, v.data.id); });
        return;
      }
      obnovData();
    });
  });

  $("pk-smazat").addEventListener("click", function () {
    var id = klientId;
    api("/api/klienti/" + id, "DELETE").then(function (v) {
      if (!v.ok) {
        $("pk-chyba").hidden = false;
        $("pk-chyba").textContent = textChyby(v, t("klient.chyba"));
        return;
      }
      if (panelKlient) panelKlient.zavri();
      SimteGen.vratitelne(t("klient.smazan"), function () {
        return api("/api/klienti/" + id + "/obnovit", "POST").then(obnovData);
      });
      if (cesta().sekce !== "vrata" || cesta().id) jdi("#vrata");
      else obnovData();
    });
  });

  // After a change elsewhere: what is on screen now, from the server.
  function obnovData() {
    prejdi();
  }

  /* ── Vrata (panel přidat / upravit) ──────────────────────────────── */

  var formVrata = $("form-vrata");
  var fVrata = SimteGen.formular(formVrata);
  var upravovana = null;
  var panelVrata = null;

  // The client: free text with a menu of the known ones. Only a client picked
  // from the menu is used; a name just typed makes a new one — two people of
  // the same name are never joined. In an edit the gate moves between known
  // clients only.
  var poleKlienta = $("pv-klient");
  var nabidkaKlientu = $("pv-klienti");
  var vybranyKlient = null;
  var aktivniKlient = -1;
  var KLIENTU_V_NABIDCE = 6;

  function zavriNabidku() {
    nabidkaKlientu.hidden = true;
    aktivniKlient = -1;
    poleKlienta.setAttribute("aria-expanded", "false");
    poleKlienta.removeAttribute("aria-activedescendant");
  }

  function vyberKlienta(k) {
    vybranyKlient = k;
    poleKlienta.value = k ? k.nazev : "";
    zavriNabidku();
    // The form drops an error shown at the field.
    poleKlienta.dispatchEvent(new Event("change", { bubbles: true }));
    ukazKlienta();
  }

  // The known clients the typed text fits: every word of it in the name or in
  // the details the menu shows, so a row of the menu typed over finds itself.
  // Those found by the name come first.
  function najdiKlienty() {
    var f = bezDiakritiky(poleKlienta.value).trim();
    var slova = f.split(/[\s,·]+/).filter(Boolean);
    var adresy = {};
    (stav.vrata || []).forEach(function (v) {
      if (v.adresa && !adresy[v.klient_id]) adresy[v.klient_id] = v.adresa;
    });
    var podleJmena = [], ostatni = [];
    stav.klienti.forEach(function (k) {
      // What tells two clients of the same name apart.
      var radek = { klient: k, podrobnosti: [adresy[k.id], k.email || k.telefon].filter(Boolean).join(" · ") };
      var text = bezDiakritiky([k.nazev, adresy[k.id], k.email, k.telefon].filter(Boolean).join(" "));
      if (bezDiakritiky(k.nazev).indexOf(f) >= 0) podleJmena.push(radek);
      else if (slova.length && slova.every(function (s) { return text.indexOf(s) >= 0; })) ostatni.push(radek);
    });
    return podleJmena.concat(ostatni).slice(0, KLIENTU_V_NABIDCE);
  }

  // Each row is a real button, for a finger, Tab and a screen reader alike.
  // The menu stays until a client is picked, the text fits nobody, or Escape.
  function otevriNabidku() {
    zavriNabidku();
    var nalezeni = vybranyKlient ? [] : najdiKlienty();
    if (!nalezeni.length) return;
    nabidkaKlientu.replaceChildren.apply(nabidkaKlientu, nalezeni.map(function (r, i) {
      var li = prvek("li");
      li.setAttribute("role", "presentation");
      var b = prvek("button", "radek");
      b.type = "button";
      b.id = "pv-klient-" + i;
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", "false");
      Object.assign(b.style, { width: "100%", padding: "var(--mezera-2) var(--mezera-4)", borderWidth: "0 0 1px",
        background: "none", font: "inherit", textAlign: "left", cursor: "pointer" });
      var hlavni = prvek("span", "hlavni");
      hlavni.appendChild(celyNazev(r.klient.nazev));
      if (r.podrobnosti) hlavni.appendChild(prvek("span", "", r.podrobnosti));
      b.appendChild(hlavni);
      // The focus stays in the field: leaving it would report it as unfinished.
      b.addEventListener("mousedown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () {
        var zKlavesnice = document.activeElement === b;
        vyberKlienta(r.klient);
        if (zKlavesnice) poleKlienta.focus();
      });
      li.appendChild(b);
      return li;
    }));
    nabidkaKlientu.hidden = false;
    poleKlienta.setAttribute("aria-expanded", "true");
  }

  function oznacKlienta(i) {
    var radky = nabidkaKlientu.querySelectorAll("button");
    aktivniKlient = (i + radky.length) % radky.length;
    Array.prototype.forEach.call(radky, function (b, n) {
      b.setAttribute("aria-selected", String(n === aktivniKlient));
      b.style.background = n === aktivniKlient ? "var(--barva-produktu-svetla)" : "none";
    });
    poleKlienta.setAttribute("aria-activedescendant", radky[aktivniKlient].id);
  }

  function ukazPole(id, ukazat) {
    var pole = $(id);
    pole.hidden = !ukazat;
    pole.querySelector("input, select, textarea").disabled = !ukazat;
  }

  // Under the field: what saving does with the client. The e-mail and the
  // phone are asked for only when they are not known yet.
  function ukazKlienta() {
    var k = vybranyKlient;
    var nazev = poleKlienta.value.trim();
    var text = "";
    if (k) text = t("vrata.klient_znamy", { pocet: SimteGen.pocet(k.vrat, "vrata_pocet") });
    else if (nazev && upravovana) text = t("chyba.klient_neznamy");
    else if (nazev) {
      var stejny = stav.klienti.some(function (x) { return x.nazev.toLowerCase() === nazev.toLowerCase(); });
      if (stejny) text = t("vrata.klient_stejny");
      else if (!stav.klienti.length) text = t("vrata.klient_prvni");
      else text = t(najdiKlienty().length ? "vrata.klient_vyber" : "vrata.klient_novy");
    }
    if ($("pv-klient-stav").textContent !== text) $("pv-klient-stav").textContent = text;
    ukazPole("pv-email-pole", !upravovana && !(k && k.email));
    ukazPole("pv-telefon-pole", !upravovana && !(k && k.telefon));
  }

  poleKlienta.addEventListener("input", function () {
    vybranyKlient = null;
    otevriNabidku();
    ukazKlienta();
  });
  poleKlienta.addEventListener("click", otevriNabidku);
  nabidkaKlientu.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    poleKlienta.focus();
    zavriNabidku();
  });
  poleKlienta.addEventListener("keydown", function (e) {
    var otevrena = !nabidkaKlientu.hidden;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!otevrena) otevriNabidku();
      if (nabidkaKlientu.hidden) return;
      if (e.key === "ArrowDown") oznacKlienta(aktivniKlient + 1);
      else oznacKlienta(aktivniKlient < 0 ? -1 : aktivniKlient - 1);
    } else if (otevrena && (e.key === "Enter" || e.key === "Escape")) {
      // Closes only the menu: neither the form is sent nor the panel closed.
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Enter" && aktivniKlient >= 0) nabidkaKlientu.querySelectorAll("button")[aktivniKlient].click();
      else zavriNabidku();
    }
  });

  // vrata = a gate to edit, or null for a new one; klient = the client a new
  // gate is for (chosen in advance after "Přidat klienta").
  function otevriPanelVrata(vrata, klient) {
    var pripraveno = stav.vrata ? Promise.resolve() : nactiVrata();
    pripraveno.then(function () {
      upravovana = vrata ? vrata.id : null;
      formVrata.reset();
      fVrata.hotovo();
      $("pv-chyba").hidden = true;
      $("pv-nadpis").textContent = t(vrata ? "vrata.upravit" : "vrata.pridat");
      $("pv-posledni-popisek").textContent = t(vrata ? "vrata.posledni_pred" : "vrata.posledni");
      $("pv-vice").hidden = !vrata;
      $("pv-vice").open = false;
      formVrata.elements.posledni_servis.max = dnesIso();
      var el = formVrata.elements;
      var koho = vrata ? vrata.klient.id : klient;
      vyberKlienta(stav.klienti.filter(function (k) { return k.id === koho; })[0] || null);
      if (vrata) {
        el.oznaceni.value = vrata.oznaceni || "";
        el.druh.value = vrata.druh;
        el.adresa.value = vrata.adresa || "";
        el.vyrobce_pohonu.value = vrata.vyrobce_pohonu || "";
        el.model_pohonu.value = vrata.model_pohonu || "";
        el.vyrobni_cislo.value = vrata.vyrobni_cislo || "";
        el.rok_montaze.value = vrata.rok_montaze || "";
        el.interval_mesicu.value = String(vrata.interval_mesicu || 12);
        el.posledni_servis.value = isoZDne(vrata.posledni_servis_pred);
      }
      // What is filled in must not stay unseen.
      $("pv-dalsi").open = Boolean(vrata && (vrata.adresa || vrata.vyrobce_pohonu || vrata.model_pohonu ||
        vrata.vyrobni_cislo || vrata.rok_montaze || Number(vrata.interval_mesicu) !== 12));
      panelVrata = otevriPanel("panel-vrata");
    });
  }

  var POLE_VRAT = {
    klient_nazev: "klient", klient_neznamy: "klient", email_neplatny: "klient_email",
    telefon_neplatny: "klient_telefon", vrata_oznaceni: "oznaceni", rok_neplatny: "rok_montaze",
    datum_neplatne: "posledni_servis", datum_budouci: "posledni_servis",
  };

  formVrata.addEventListener("submit", function (e) {
    e.preventDefault();
    var el = formVrata.elements;
    if (upravovana && !vybranyKlient) { fVrata.chyba("klient", t("chyba.klient_neznamy")); return; }
    var telo = {
      oznaceni: el.oznaceni.value, druh: el.druh.value, adresa: el.adresa.value,
      vyrobce_pohonu: el.vyrobce_pohonu.value, model_pohonu: el.model_pohonu.value,
      vyrobni_cislo: el.vyrobni_cislo.value, rok_montaze: el.rok_montaze.value,
      interval_mesicu: Number(el.interval_mesicu.value), posledni_servis: el.posledni_servis.value || null,
    };
    if (vybranyKlient) {
      telo.klient_id = vybranyKlient.id;
      // A hidden field is disabled and the client has that detail already.
      if (!el.klient_email.disabled) telo.klient_email = el.klient_email.value;
      if (!el.klient_telefon.disabled) telo.klient_telefon = el.klient_telefon.value;
    } else {
      telo.klient = { nazev: el.klient.value, email: el.klient_email.value, telefon: el.klient_telefon.value,
        jazyk: SimteGen.jazyk() };
    }
    var id = upravovana;
    var odemkni = zamkniFormular(formVrata);
    if (!odemkni) return;
    api(id ? "/api/vrata/" + id : "/api/vrata", id ? "PUT" : "POST", telo).then(function (v) {
      odemkni();
      if (!v.ok) {
        var pole = POLE_VRAT[v.data.kod];
        if (pole && el[pole] && !el[pole].disabled) { fVrata.chyba(pole, SimteGen.chyba(v.data, t("vrata.chyba_ulozeni"))); return; }
        $("pv-chyba").hidden = false;
        $("pv-chyba").textContent = textChyby(v, t("vrata.chyba_ulozeni"));
        return;
      }
      fVrata.hotovo();
      if (panelVrata) panelVrata.zavri();
      toast(t(id ? "vrata.ulozena" : "vrata.pridana"));
      stav.vrata = null;
      jdi("#vrata/" + (id || v.data.id));
    });
  });

  $("pv-smazat").addEventListener("click", function () {
    var id = upravovana;
    if (!id) return;
    api("/api/vrata/" + id, "DELETE").then(function (v) {
      if (!v.ok) {
        $("pv-chyba").hidden = false;
        $("pv-chyba").textContent = textChyby(v, t("vrata.chyba_ulozeni"));
        return;
      }
      if (panelVrata) panelVrata.zavri();
      stav.detail = null;
      stav.vybrana = null;
      SimteGen.vratitelne(t("vrata.smazana"), function () {
        return api("/api/vrata/" + id + "/obnovit", "POST").then(function () { jdi("#vrata/" + id); });
      });
      jdi("#vrata");
    });
  });

  /* ── Detail vrat ─────────────────────────────────────────────────── */

  function prepniDetail(co) {
    $("detail-nacitani").hidden = co !== "nacitani";
    $("detail-chyba").hidden = co !== "chyba";
    $("detail-obsah").hidden = co !== "obsah";
  }

  function nactiDetail(id) {
    if (stav.vybrana !== id) stav.rozbalene.historie = false;
    stav.vybrana = id;
    if (!stav.detail || stav.detail.vrata.id !== id) prepniDetail("nacitani");
    if (stav.vrata) vykresliSeznam($("detail-seznam"), "", id);
    else nactiVrata();
    return api("/api/vrata/" + id).then(function (v) {
      if (stav.vybrana !== id) return;
      if (!v.ok) {
        nespojeno(v);
        $("detail-chyba-text").textContent = v.status === 404 ? t("chyba.vrata_nejsou") : textChyby(v, t("detail.chyba"));
        prepniDetail("chyba");
        return;
      }
      SimteGen.spojeno();
      stav.detail = v.data;
      vykresliDetail();
    });
  }

  function adresaStitku(kod) {
    return location.origin + "/stitek?k=" + encodeURIComponent(kod);
  }

  var qrSlib = null;
  function nactiQR() {
    if (!qrSlib) {
      qrSlib = new Promise(function (hotovo, chyba) {
        var s = document.createElement("script");
        s.src = "qr.js";
        s.addEventListener("load", function () { hotovo(window.GatelogQR); });
        s.addEventListener("error", function () { qrSlib = null; chyba(new Error("qr")); });
        document.head.appendChild(s);
      });
    }
    return qrSlib;
  }

  function vykresliDetail() {
    var d = stav.detail;
    var v = d.vrata;
    prepniDetail("obsah");
    $("detail-nazev").textContent = v.oznaceni;
    $("detail-podnadpis").textContent = [v.klient.nazev, v.adresa].filter(Boolean).join(" · ");
    // Only here, for the signed-in firm: never on the label or in the protocol.
    $("detail-email").textContent = v.klient.email || t("stav.bez_emailu");
    var pohon = [t("druh." + v.druh), [v.vyrobce_pohonu, v.model_pohonu].filter(Boolean).join(" ")];
    if (v.vyrobni_cislo) pohon.push(t("detail.vyrobni_cislo", { cislo: v.vyrobni_cislo }));
    if (v.rok_montaze) pohon.push(t("detail.rok", { rok: String(v.rok_montaze) }));
    $("detail-pohon").textContent = pohon.filter(Boolean).join(" · ");
    var pristi = $("detail-pristi");
    pristi.textContent = v.pristi_servis ? SimteGen.datum(v.pristi_servis, { rok: true }) : t("vrata.bez_terminu");
    oznacPoTerminu(pristi, v.pristi_servis);
    $("detail-interval").textContent = t("interval." + v.interval_mesicu);
    $("detail-vysledek").textContent = d.servisy[0] ? vyjimkaVysledku(d.servisy[0]) : "";

    var historie = $("detail-historie");
    historie.replaceChildren();
    prvnichPet("historie", d.servisy).forEach(function (s) {
      var li = prvek("li");
      var a = prvek("a", "radek");
      a.href = "#protokol/" + s.id;
      var hlavni = prvek("span", "hlavni");
      hlavni.appendChild(prvek("strong", "", SimteGen.datum(s.datum, { rok: true })));
      hlavni.appendChild(prvek("span", "", [t("druh_servisu." + s.druh), s.technik].filter(Boolean).join(" · ")));
      a.appendChild(hlavni);
      a.appendChild(prvek("span", "vpravo", vyjimkaVysledku(s)));
      li.appendChild(a);
      historie.appendChild(li);
    });
    $("detail-bez-historie").hidden = d.servisy.length > 0;

    // z=aplikace: the preview shows a way back (the Play app has no address bar).
    $("detail-nahled").href = adresaStitku(v.stitek_kod) + "&z=aplikace";
    $("stitek-kod").textContent = v.stitek_kod;
    // The printed label hangs on the gate for anyone to read: the gate's
    // label only, never the client's name (it stays in the heading above).
    $("stitek-oznaceni").textContent = v.oznaceni;
    vykresliFirmuNaStitku();
    vykresliQR();
    vykresliSeznam($("detail-seznam"), "", v.id);
  }

  // Empty for a passed service: only the exceptions are written out.
  function vyjimkaVysledku(s) {
    return s.vysledek === "vyhovuje" ? "" : t("vysledek." + s.vysledek);
  }

  // The code is drawn only when the label is open.
  function vykresliQR() {
    var qr = $("stitek-qr");
    qr.replaceChildren();
    if (!stav.detail || !$("detail-stitek").open) return;
    var v = stav.detail.vrata;
    nactiQR().then(function (QR) {
      if (!stav.detail || stav.detail.vrata.id !== v.id) return;
      qr.replaceChildren(QR.svg(adresaStitku(v.stitek_kod), { velikost: 168, popis: t("stitek.qr_popis") }));
    }).catch(function () {
      qr.replaceChildren(prvek("span", "popisek", t("stitek.qr_chyba")));
    });
  }
  $("detail-stitek").addEventListener("toggle", vykresliQR);

  function vykresliFirmuNaStitku() {
    var f = stav.firma;
    $("stitek-firma").textContent = f && f.nazev ? [f.nazev, f.telefon].filter(Boolean).join(" · ") : t("stitek.firma_chybi");
  }

  $("detail-upravit").addEventListener("click", function () {
    if (stav.detail) otevriPanelVrata(stav.detail.vrata);
  });
  $("detail-zapsat").addEventListener("click", function () {
    if (stav.detail) jdi("#servis/" + stav.detail.vrata.id);
  });

  /* ── Zápis servisu ───────────────────────────────────────────────── */

  var formServis = $("form-servis");
  var fServis = SimteGen.formular(formServis);

  // The checklist is drawn once, before the draft comes back (simtegen.js
  // restores it after /api/ja), so a half-filled protocol returns whole. Each
  // item keeps its mark in a hidden field: "" (not marked), "zavada" or
  // "nehodnoceno"; a tap on the mark that is on takes it off.
  BODY.forEach(function (bod) {
    var li = prvek("li", "radek");
    var vstup = prvek("input");
    vstup.type = "text";
    vstup.name = "bod_" + bod;
    vstup.hidden = true;
    li.appendChild(vstup);
    var nazev = prvek("button", "hlavni");
    nazev.type = "button";
    nazev.setAttribute("data-oznacit", "nehodnoceno");
    Object.assign(nazev.style, { minHeight: "var(--dotyk)", padding: "0", border: "0", background: "none",
      font: "inherit", color: "inherit", textAlign: "left", cursor: "pointer" });
    // What mechanics covers is written out in the protocol.
    nazev.appendChild(celyNazev(t(bod === "mechanika" ? "bod.mechanika_kratce" : "bod." + bod)));
    nazev.appendChild(prvek("span"));
    li.appendChild(nazev);
    var zavada = prvek("button", "tlacitko vedlejsi", t("stav_bodu.zavada"));
    zavada.type = "button";
    zavada.setAttribute("data-oznacit", "zavada");
    zavada.setAttribute("aria-label", t("stav_bodu.zavada") + ": " + t("bod." + bod));
    li.appendChild(zavada);
    $("servis-body").appendChild(li);
  });

  $("servis-vysledek").setAttribute("data-chyba", t("chyba.vysledek_chybi"));

  // A change made by a button goes the way of a typed one: the draft is saved
  // and the screen redrawn by the form's own listeners.
  function nastavPole(pole, hodnota) {
    pole.value = hodnota;
    pole.dispatchEvent(new Event("change", { bubbles: true }));
  }

  $("servis-body").addEventListener("click", function (e) {
    var tlacitko = e.target.closest("[data-oznacit]");
    if (!tlacitko) return;
    var pole = tlacitko.parentNode.querySelector("input");
    var znacka = tlacitko.getAttribute("data-oznacit");
    nastavPole(pole, pole.value === znacka ? "" : znacka);
  });
  // A missing result is reported on saving only: not on leaving the field
  // (simtegen.js checks on focusout), and another type drops the old report —
  // a change of a field not required for the moment makes simtegen.js clear it.
  var poleVysledku = $("servis-vysledek");
  poleVysledku.addEventListener("focusout", function (e) { e.stopPropagation(); });
  Array.prototype.forEach.call(formServis.querySelectorAll("[data-druh]"), function (b) {
    b.addEventListener("click", function () {
      var druh = b.getAttribute("data-druh");
      if (druh === formServis.elements.druh.value) return;
      nastavPole(formServis.elements.druh, druh);
      poleVysledku.required = false;
      nastavPole(poleVysledku, poleVysledku.value);
      poleVysledku.required = true;
    });
  });

  // An item without a mark: in order after an inspection (the button says so
  // before saving), not checked when the visit was a repair or an installation.
  function hodnotaBodu(bod) {
    var znacka = formServis.elements["bod_" + bod].value;
    if (znacka === "zavada" || znacka === "nehodnoceno") return znacka;
    return formServis.elements.druh.value === "prohlidka" ? "ok" : "nehodnoceno";
  }

  function popisekPopisu(druh) {
    return t(druh === "prohlidka" ? "servis.zavady" : "servis.popis_" + druh);
  }

  // The button says exactly what it saves.
  function textUlozeni(druh, zavad, nehodnoceno) {
    if (druh !== "prohlidka") {
      return zavad ? t("servis.ulozit_" + druh + "_zavady", { n: zavad }) : t("servis.ulozit_" + druh);
    }
    if (!zavad && !nehodnoceno) return t("servis.ulozit_vse");
    var klic = zavad && nehodnoceno ? "oboji" : zavad ? "zavady" : "nehodnoceno";
    if (zavad + nehodnoceno === BODY.length) klic += "_bez_ostatnich";
    return t("servis.ulozit_" + klic, { n: zavad || nehodnoceno, nehodnoceno: nehodnoceno });
  }

  var nakreslenyDruh = "prohlidka";
  function vykresliServis() {
    var el = formServis.elements;
    var druh = el.druh.value;
    var prohlidka = druh === "prohlidka";
    Array.prototype.forEach.call(formServis.querySelectorAll("[data-druh]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-druh") === druh));
    });
    $("servis-kdy-text").textContent = [
      el.datum.value && SimteGen.datum(new Date(el.datum.value + "T12:00"), { dny: true }),
      el.technik.value.trim() || t("servis.bez_technika"),
    ].filter(Boolean).join(" · ");

    var obal = $("servis-body-obal");
    obal.querySelector("summary").hidden = prohlidka;
    if (druh !== nakreslenyDruh) obal.open = prohlidka;
    nakreslenyDruh = druh;
    $("servis-body-napoveda").textContent = t(prohlidka ? "servis.napoveda_body" : "servis.napoveda_neoznacene");

    var zavad = 0, nehodnoceno = 0;
    BODY.forEach(function (bod, i) {
      var hodnota = hodnotaBodu(bod);
      var jeZavada = hodnota === "zavada";
      var jeNehodnoceno = prohlidka && hodnota === "nehodnoceno";
      if (jeZavada) zavad += 1;
      if (jeNehodnoceno) nehodnoceno += 1;
      var li = $("servis-body").children[i];
      var nazev = li.querySelector('[data-oznacit="nehodnoceno"]');
      nazev.disabled = !prohlidka;
      nazev.setAttribute("aria-pressed", String(jeNehodnoceno));
      nazev.lastChild.textContent = jeNehodnoceno ? t("stav_bodu.nehodnoceno") : "";
      var zavada = li.querySelector('[data-oznacit="zavada"]');
      zavada.className = "tlacitko " + (jeZavada ? "varovne" : "vedlejsi");
      zavada.style.background = jeZavada ? "var(--barva-chyba-pozadi)" : "";
      zavada.setAttribute("aria-pressed", String(jeZavada));
    });

    $("servis-zavady-popisek").textContent = popisekPopisu(druh);
    ukazPole("servis-zavady-pole", !prohlidka || zavad > 0);
    var sVysledkem = !prohlidka || zavad + nehodnoceno > 0;
    ukazPole("servis-vysledek-pole", sVysledkem);
    // Never a result left from a state that is gone.
    if (!sVysledkem) el.vysledek_servisu.value = "";
    $("servis-ulozit").textContent = textUlozeni(druh, zavad, nehodnoceno);
  }
  formServis.addEventListener("input", vykresliServis);
  formServis.addEventListener("change", vykresliServis);

  // An empty protocol of a gate (its number; "" = none yet), on today's date.
  // A draft that comes back overrides it.
  function vychoziServis(vrataId) {
    var el = formServis.elements;
    formServis.reset();
    el.vrata.value = String(vrataId);
    el.datum.value = el.datum.max = dnesIso();
    el.technik.value = stav.technik;
    $("servis-kdy").open = false;
    vykresliServis();
  }
  vychoziServis("");

  function otevriServis(vrataId) {
    stav.servisVrata = vrataId;
    $("servis-zpet").href = "#vrata/" + vrataId;
    $("servis-chyba").hidden = true;
    $("servis-ulozit").disabled = odesila($("servis-ulozit"));
    formServis.elements.datum.max = dnesIso();
    var znama = stav.detail && stav.detail.vrata.id === vrataId ? Promise.resolve({ ok: true, data: stav.detail })
      : api("/api/vrata/" + vrataId);
    return Promise.all([znama, fServis.koncept]).then(function (vysledky) {
      var v = vysledky[0];
      if (!v.ok) {
        nespojeno(v);
        $("servis-chyba").hidden = false;
        $("servis-chyba").textContent = v.status === 404 ? t("chyba.vrata_nejsou") : textChyby(v, t("detail.chyba"));
        $("servis-ulozit").disabled = v.status === 404 || odesila($("servis-ulozit"));
        return;
      }
      stav.detail = v.data;
      var vrata = v.data.vrata;
      $("servis-nadpis").textContent = t("servis.titulek_vrat", { oznaceni: vrata.oznaceni });
      // A draft of the same gate stays (signal lost at the gate); a draft of
      // another gate gives way to a clean protocol. Until build 45 a draft
      // named its gate "client · label".
      var koncept = formServis.elements.vrata;
      if (koncept.value === vrata.klient.nazev + " · " + vrata.oznaceni) koncept.value = String(vrataId);
      if (koncept.value !== String(vrataId)) {
        fServis.hotovo();
        vychoziServis(vrataId);
      }
    });
  }

  var POLE_SERVISU = {
    datum_neplatne: "datum", datum_budouci: "datum", zavady_popis: "zavady", vysledek_chybi: "vysledek_servisu",
  };
  formServis.addEventListener("submit", function (e) {
    e.preventDefault();
    var vrataId = stav.servisVrata;
    if (!vrataId) {
      $("servis-chyba").hidden = false;
      $("servis-chyba").textContent = t("chyba.vrata_nejsou");
      return;
    }
    var body = {};
    BODY.forEach(function (b) { body[b] = hodnotaBodu(b); });
    var el = formServis.elements;
    var odemkni = zamkniFormular(formServis);
    if (!odemkni) return;
    $("servis-chyba").hidden = true;
    api("/api/servisy", "POST", {
      vrata_id: vrataId, datum: el.datum.value, druh: el.druh.value, technik: el.technik.value,
      // What is hidden is not sent.
      body: body, zavady: el.zavady.disabled ? "" : el.zavady.value, vysledek: el.vysledek_servisu.value,
    }).then(function (v) {
      odemkni();
      if (!v.ok) {
        var pole = POLE_SERVISU[v.data.kod];
        if (pole) { fServis.chyba(pole, SimteGen.chyba(v.data, t("servis.chyba"))); return; }
        $("servis-chyba").hidden = false;
        $("servis-chyba").textContent = v.status === 0 ? t("servis.chyba_sit") : textChyby(v, t("servis.chyba"));
        nespojeno(v);
        return;
      }
      stav.technik = el.technik.value.trim();
      fServis.hotovo();
      vychoziServis("");
      toast(v.data.pristi_servis
        ? t("servis.ulozeno", { datum: SimteGen.datum(v.data.pristi_servis, { rok: true }) })
        : t("servis.ulozeno_bez"));
      stav.detail = null;
      jdi("#vrata/" + vrataId);
    });
  });

  /* ── Protokol ────────────────────────────────────────────────────── */

  function prepniProtokol(co) {
    $("protokol-nacitani").hidden = co !== "nacitani";
    $("protokol-chyba").hidden = co !== "chyba";
    $("protokol").hidden = co !== "obsah";
    $("protokol-akce").hidden = co !== "obsah";
    if (co !== "obsah") $("protokol-akce").open = false;
  }

  // A label and its value. styl.css keeps table headers on one line
  // (white-space: nowrap); a long checklist item ("Síla zavírání a reverzace
  // na překážku") then pushed the value out of sight on a phone and off the
  // printed page. Here the label wraps.
  function radekUdaju(nazev, hodnota, zvyraznit) {
    var tr = prvek("tr");
    var th = prvek("th", "", nazev);
    th.scope = "row";
    th.style.whiteSpace = "normal";
    tr.appendChild(th);
    var td = prvek("td");
    td.appendChild(prvek(zvyraznit ? "strong" : "span", "", hodnota));
    tr.appendChild(td);
    return tr;
  }

  function nactiProtokol(id) {
    stav.protokol = id;
    if (!stav.protokolData || stav.protokolData.servis.id !== id) prepniProtokol("nacitani");
    return api("/api/servisy/" + id).then(function (v) {
      if (stav.protokol !== id) return;
      if (!v.ok) {
        nespojeno(v);
        $("protokol-chyba").textContent = v.status === 404 ? t("chyba.servis_neni") : textChyby(v, t("protokol.chyba"));
        prepniProtokol("chyba");
        return;
      }
      SimteGen.spojeno();
      stav.protokolData = v.data;
      var s = v.data.servis, vr = v.data.vrata, f = v.data.firma;
      $("protokol-zpet").href = "#vrata/" + vr.id;
      $("protokol-nadpis").textContent = t("protokol.titulek", { oznaceni: vr.oznaceni });
      var udaje = [
        [t("protokol.klient"), v.data.klient.nazev],
        [t("protokol.vrata"), vr.oznaceni + " · " + t("druh." + vr.druh)],
        [t("protokol.adresa"), vr.adresa],
        [t("protokol.pohon"), [vr.vyrobce_pohonu, vr.model_pohonu].filter(Boolean).join(" ")],
        [t("protokol.vyrobni_cislo"), vr.vyrobni_cislo],
        [t("protokol.rok"), vr.rok_montaze ? String(vr.rok_montaze) : ""],
        [t("protokol.datum"), SimteGen.datum(s.datum, { rok: true })],
        [t("protokol.druh"), t("druh_servisu." + s.druh)],
        [t("protokol.technik"), s.technik],
        [t("protokol.firma"), f ? [f.nazev, f.telefon, f.email_odpovedi].filter(Boolean).join(" · ") : ""],
      ].filter(function (r) { return r[1]; });
      $("protokol-udaje").replaceChildren.apply($("protokol-udaje"), udaje.map(function (r) {
        return radekUdaju(r[0], r[1]);
      }));
      $("protokol-body").replaceChildren.apply($("protokol-body"), BODY.map(function (b) {
        var hodnota = s.body[b] || "nehodnoceno";
        var tr = radekUdaju(t("bod." + b), t("stav_bodu." + hodnota), hodnota === "zavada");
        // The result keeps its line, on a phone and on paper.
        tr.lastChild.style.whiteSpace = "nowrap";
        return tr;
      }));
      $("protokol-zavady-obal").hidden = !s.zavady;
      $("protokol-zavady-nadpis").textContent = popisekPopisu(s.druh);
      $("protokol-zavady").textContent = s.zavady || "";
      $("protokol-vysledek").textContent = t("protokol.vysledek", { vysledek: t("vysledek." + s.vysledek) });
      prepniProtokol("obsah");
    });
  }

  $("protokol-smazat").addEventListener("click", function () {
    var data = stav.protokolData;
    if (!data) return;
    var id = data.servis.id, vrataId = data.vrata.id;
    api("/api/servisy/" + id, "DELETE").then(function (v) {
      if (!v.ok) {
        toast(textChyby(v, t("protokol.chyba")));
        return;
      }
      stav.detail = null;
      SimteGen.vratitelne(t("protokol.smazan"), function () {
        return api("/api/servisy/" + id + "/obnovit", "POST").then(function () {
          stav.detail = null;
          jdi("#vrata/" + vrataId);
        });
      });
      jdi("#vrata/" + vrataId);
    });
  });

  /* ── Účet ────────────────────────────────────────────────────────── */

  var formFirma = $("form-firma");
  var fFirma = SimteGen.formular(formFirma);

  // stav.firma: null = not loaded (yet), {} = the server has no details yet.
  function nactiFirmu() {
    return api("/api/firma").then(function (v) {
      if (!v.ok) return v;
      var f = stav.firma = v.data.firma || {};
      if (!formFirma.contains(document.activeElement)) {
        formFirma.elements.nazev.value = f.nazev || "";
        formFirma.elements.telefon.value = f.telefon || "";
        formFirma.elements.email_odpovedi.value = f.email_odpovedi || "";
      }
      ukazFirmu();
      return v;
    });
  }

  // The company's name where the app shows it: its row in Account, the label.
  function ukazFirmu() {
    var f = stav.firma;
    $("ucet-firma-stav").textContent = f.nazev && f.telefon ? f.nazev : t("ucet.firma_doplnit");
    if (stav.detail) vykresliFirmuNaStitku();
  }

  function nactiUcet() {
    if (stav.ja) {
      $("ucet-email").textContent = stav.ja.email || "";
      ukazPredplatne(stav.ja.predplatne);
    }
    nactiFirmu();
    nactiHlaseni();
  }

  var POLE_FIRMY = { firma_nazev: "nazev", telefon_neplatny: "telefon", email_neplatny: "email_odpovedi" };
  formFirma.addEventListener("submit", function (e) {
    e.preventDefault();
    var el = formFirma.elements;
    var odemkni = zamkniFormular(formFirma);
    if (!odemkni) return;
    api("/api/firma", "PUT", {
      nazev: el.nazev.value, telefon: el.telefon.value, email_odpovedi: el.email_odpovedi.value,
    }).then(function (v) {
      odemkni();
      if (!v.ok) {
        var pole = POLE_FIRMY[v.data.kod];
        if (pole) fFirma.chyba(pole, SimteGen.chyba(v.data, t("ucet.firma_chyba")));
        else toast(textChyby(v, t("ucet.firma_chyba")));
        return;
      }
      fFirma.hotovo();
      stav.firma = v.data.firma;
      ukazFirmu();
      toast(t("ucet.firma_ulozeno"));
    });
  });

  // Ordering makes sense once the trial is running out or over: a payment
  // counts from the day it is marked, so an early one would cost the rest
  // of the free trial. It opens with this calendar day — the one the card names.
  var OBJEDNAT_DNI_PREDEM = 7;
  function denObjednavky(platiDo) {
    var d = new Date(platiDo * 1000);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - OBJEDNAT_DNI_PREDEM);
  }

  var vyprseleOtevreno = false;
  function ukazPredplatne(p) {
    var text = $("predplatne-text");
    var radek = $("ucet-predplatne");
    radek.hidden = $("predplatne-karta").hidden = !p;
    if (!p) {
      $("objednavka-obal").hidden = $("objednavka-nahled").hidden = true;
      return;
    }
    var zkusebni = p.stav === "zkusebni";
    var lzeObjednat = p.stav === "vyprselo" || (zkusebni && Date.now() >= denObjednavky(p.plati_do).getTime())
      || (p.stav === "aktivni" && p.dni_zbyva <= 14);
    // The price and the order day only where play.js has proved a browser: in
    // the app from Google Play nothing may point to paying elsewhere. Abroad
    // there is no invoice order, so no day either (simtegen.js says so there).
    var trida = document.documentElement.classList;
    var web = trida.contains("sg-web") && !trida.contains("sg-v-aplikaci");
    var predObjednavkou = web && !lzeObjednat && !trida.contains("sg-mimo-cesko");
    $("objednavka-obal").hidden = !lzeObjednat;
    // Until the order opens the consumer can read what they will confirm.
    $("objednavka-nahled").hidden = !predObjednavkou;
    $("predplatne-cena").hidden = !(web && zkusebni);
    $("predplatne-objednat").hidden = !(predObjednavkou && zkusebni);
    if (zkusebni) {
      $("predplatne-objednat").textContent = t("predplatne.objednat_od", {
        datum: SimteGen.datum(denObjednavky(p.plati_do), { rok: true }),
        pocet: SimteGen.pocet(OBJEDNAT_DNI_PREDEM, "sg.dny"),
      });
    }
    prepocitejObjednavku();
    text.className = "zprava";
    if (p.stav === "aktivni") {
      text.textContent = t("predplatne.aktivni", { datum: SimteGen.datum(p.plati_do, { rok: true }) });
      $("ucet-predplatne-stav").textContent = t("ucet.predplatne_aktivni",
        { datum: SimteGen.datum(p.plati_do, { rok: true }) });
    } else if (zkusebni) {
      text.textContent = t("predplatne.zkusebni", { pocet: SimteGen.pocet(p.dni_zbyva, "sg.dny"),
        datum: SimteGen.datum(p.plati_do, { rok: true }) });
      $("ucet-predplatne-stav").textContent = t("ucet.predplatne_zkusebni",
        { pocet: SimteGen.pocet(p.dni_zbyva, "sg.dny") });
    } else {
      text.className = "zprava chyba";
      text.textContent = t("predplatne.vyprselo");
      $("ucet-predplatne-stav").textContent = t("ucet.predplatne_vyprselo");
      // Opened once: this runs again on every change of <html>, and a row the
      // customer closed stays closed.
      if (!vyprseleOtevreno) radek.open = vyprseleOtevreno = true;
    }
  }
  // Browser or Google Play, Czechia or not: classes on <html> that the
  // template's scripts add only after their own requests.
  new MutationObserver(function () {
    if (stav.prihlasen) ukazPredplatne(stav.ja.predplatne);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  // The approved monthly price from cenik.json (SimteGen writes it); without
  // it the total stays "podle ceníku".
  var mesicniCena = null;
  SimteGen.cenik().then(function (c) {
    if (!c || !Array.isArray(c.polozky)) return;
    var p = c.polozky.filter(function (x) { return x && x.id === "mesic"; })[0] || c.polozky[0];
    var czk = Number(String((p && p.ceny && p.ceny.CZK) == null ? "" : p.ceny.CZK).replace(",", "."));
    if (!isFinite(czk) || czk <= 0) return;
    mesicniCena = czk;
    $("objednavka-cenik").textContent = t("objednavka.cenik", { cena: SimteGen.kc(czk) });
    prepocitejObjednavku();
  });

  function prepocitejObjednavku() {
    var mesice = Number($("objednavka-mesice").value);
    $("objednavka-celkem").textContent = mesicniCena
      ? t("objednavka.celkem_cena", { cena: SimteGen.kc(mesice * mesicniCena), mesice: SimteGen.pocet(mesice, "mesic") })
      : t("objednavka.podle_ceniku");
  }
  $("objednavka-mesice").addEventListener("change", prepocitejObjednavku);
  $("objednavka-spotrebitel").addEventListener("change", function () {
    $("objednavka-souhlas-radek").hidden = !$("objednavka-spotrebitel").checked;
  });
  $("objednavka-poslat").addEventListener("click", function () {
    var zprava = $("objednavka-zprava");
    var odemkni = zamkni($("objednavka-poslat"));
    if (!odemkni) return;
    zprava.className = "zprava";
    zprava.textContent = t("odesilam");
    var mesice = Number($("objednavka-mesice").value);
    api("/api/objednavka", "POST", {
      mesice: mesice,
      cena_czk: mesicniCena ? mesice * mesicniCena : null,
      fakturace: $("objednavka-fakturace").value,
      spotrebitel: $("objednavka-spotrebitel").checked,
      souhlas_zahajeni: $("objednavka-spotrebitel").checked && $("objednavka-souhlas").checked,
    }).then(function (v) {
      odemkni();
      if (!v.ok) {
        zprava.className = "zprava chyba";
        zprava.textContent = textChyby(v, t("objednavka.chyba"));
        return;
      }
      zprava.textContent = v.data.emaily ? t("objednavka.diky_email") : t("objednavka.diky");
    });
  });

  var STAVY_HLASENI = ["nove", "vyrizuje_se", "vyrizeno", "odlozeno"];
  function nactiHlaseni() {
    return api("/api/hlaseni").then(function (v) {
      var seznam = $("hlaseni-seznam");
      seznam.replaceChildren();
      if (!v.ok) return;
      var hlaseni = v.data.hlaseni || [];
      $("ucet-odpoved").hidden = !hlaseni.some(function (h) { return h.odpoved; });
      hlaseni.forEach(function (h) {
        var li = prvek("li", "radek");
        var hlavni = prvek("span", "hlavni");
        var stavText = STAVY_HLASENI.indexOf(h.stav) >= 0 ? t("hlaseni." + h.stav) : h.stav;
        hlavni.appendChild(prvek("strong", "", SimteGen.datum(h.vytvoreno) + " · " + stavText));
        hlavni.appendChild(prvek("span", "", h.text));
        if (h.odpoved) hlavni.appendChild(prvek("span", "", t("hlaseni.odpoved", { odpoved: h.odpoved })));
        li.appendChild(hlavni);
        seznam.appendChild(li);
      });
    });
  }

  $("hlaseni-poslat").addEventListener("click", function () {
    var zprava = $("hlaseni-zprava");
    var odemkni = zamkni($("hlaseni-poslat"));
    if (!odemkni) return;
    zprava.className = "zprava";
    zprava.textContent = t("odesilam");
    api("/api/hlaseni", "POST", { text: $("hlaseni-text").value }).then(function (v) {
      odemkni();
      if (!v.ok) {
        zprava.className = "zprava chyba";
        zprava.textContent = textChyby(v, t("hlaseni.chyba"));
        return;
      }
      $("hlaseni-text").value = "";
      zprava.textContent = t("hlaseni.diky");
      nactiHlaseni();
    });
  });

  // Home screen: the steps are always there, the button only where the browser
  // can install by itself. In the installed app there is nothing to add.
  $("plocha").hidden = window.matchMedia("(display-mode: standalone)").matches;
  var nabidkaInstalace = null;
  // Shown only while the section is open: inside a closed <details> the button
  // keeps its box but has no rendered text.
  function ukazInstalaci() {
    $("plocha-pridat").hidden = !nabidkaInstalace || !$("plocha").open;
  }
  $("plocha").addEventListener("toggle", ukazInstalaci);
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    nabidkaInstalace = e;
    ukazInstalaci();
  });
  $("plocha-pridat").addEventListener("click", function () {
    var nabidka = nabidkaInstalace;
    nabidkaInstalace = null; // the browser lets one offer be used once
    ukazInstalaci();
    if (nabidka) nabidka.prompt();
  });

  $("stahnout-data").addEventListener("click", function () {
    location.href = "/api/ucet/export";
  });

  function poOdhlaseni() {
    SimteGen.zapomenKoncepty();
    stav.prihlasen = false;
    stav.terminy = stav.vrata = stav.detail = stav.firma = null;
    stav.klienti = [];
    history.replaceState(null, "", location.pathname + location.search);
    prvniCesta = true;
    obnov();
  }

  $("odhlasit").addEventListener("click", function () {
    api("/api/odhlaseni", "POST").then(poOdhlaseni);
  });

  $("odhlasit-vsude").addEventListener("click", function () {
    SimteGen.potvrd(t("ucet.odhlasit_vsude_otazka"), {
      popis: t("ucet.odhlasit_vsude_popis"), ano: t("ucet.odhlasit_vsude_ano"),
    }).then(function (ano) {
      if (!ano) return;
      api("/api/odhlaseni", "POST", { vsude: true }).then(poOdhlaseni);
    });
  });

  $("smazat-ucet").addEventListener("click", function () {
    SimteGen.potvrd(t("ucet.smazat_otazka"), {
      popis: t("ucet.smazat_popis"), ano: t("ucet.smazat_ano"), nebezpecne: true,
    }).then(function (ano) {
      if (!ano) return;
      api("/api/ucet/smazat", "POST").then(function (v) {
        if (!v.ok) {
          var zprava = $("ucet-zprava");
          zprava.className = "zprava chyba";
          zprava.textContent = textChyby(v, t("ucet.smazat_chyba"));
          return;
        }
        poOdhlaseni();
      });
    });
  });

  /* ── Společné obsluhy ────────────────────────────────────────────── */

  function proved(akce) {
    if (akce === "firma") {
      jdi("#ucet");
      setTimeout(function () {
        formFirma.closest("details").open = true;
        $("firma-nazev").focus();
      }, 200);
    } else if (akce === "pridat-vrata") {
      otevriPanelVrata(null);
    } else if (akce === "pridat-klienta") {
      otevriKlienta(null);
    } else if (akce === "zapsat") {
      var prvni = stav.vrata && stav.vrata[0];
      jdi(prvni ? "#servis/" + prvni.id : "#vrata");
    }
  }

  document.addEventListener("click", function (e) {
    var cil = e.target && e.target.closest ? e.target : null;
    if (!cil) return;
    var akce = cil.closest("[data-akce]");
    if (akce) { e.preventDefault(); proved(akce.getAttribute("data-akce")); return; }
    var klient = cil.closest("[data-klient]");
    if (klient) { e.preventDefault(); otevriKlienta(Number(klient.getAttribute("data-klient"))); return; }
    var vse = cil.closest("[data-vse]");
    if (vse) {
      e.preventDefault();
      var klic = vse.getAttribute("data-vse");
      stav.rozbalene[klic] = !stav.rozbalene[klic];
      if (klic === "historie") vykresliDetail();
      else vykresliTerminy();
      return;
    }
    // The trial bar opens Account without changing the address; the menu link
    // to the address still there would then do nothing (no hashchange). Not for
    // the section on screen: a reload would drop what is typed in Account.
    var menu = cil.closest("#navigace [data-sekce]:not([aria-current])");
    if (menu && menu.getAttribute("href") === location.hash) { prejdi(); return; }
    var zavrit = cil.closest("[data-zavrit]");
    if (zavrit) zavriPanel(zavrit);
  });

  // The footer's help link is written by the help generator as plain Czech;
  // here it gets the app's language like every other word.
  Array.prototype.forEach.call(document.querySelectorAll('a[href="napoveda.html"]'), function (a) {
    a.textContent = t("sg.napoveda");
  });

  obnov();
})();
