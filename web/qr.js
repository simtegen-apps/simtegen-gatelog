/* Gatelog — QR kód pro štítek na vratech, bez knihoven.
 *
 * Deterministický kodér podle ISO/IEC 18004: bajtový režim (UTF-8), úroveň
 * opravy chyb M (~15 %), verze 1–6 (až 106 bajtů — adresa štítku má kolem
 * 50). Maska se vybírá podle penalizace normy. Výstup je SVG s jednou cestou
 * v barvě textu (currentColor) a tichou zónou 4 moduly; tisk ho dá černě na
 * bílou. Načítá se až v detailu vrat (aplikace.js nactiQR), první obrazovka
 * ho nepotřebuje.
 *
 *   GatelogQR.svg("https://…/stitek?k=ABCD234567", {velikost: 168, popis: "…"}) → <svg>
 *   GatelogQR.matice(text) → {n, moduly: [[bool]]}  (pro kontrolu)
 */
(function () {
  "use strict";

  // Level M: error-correction codewords per block, number of blocks (index = version).
  var ECC_BLOKU = [0, 10, 16, 26, 18, 24, 16];
  var POCET_BLOKU = [0, 1, 1, 1, 2, 2, 4];
  var MAX_VERZE = 6;

  function rawModuly(verze) {
    var r = (16 * verze + 128) * verze + 64;
    if (verze >= 2) {
      var n = Math.floor(verze / 7) + 2;
      r -= (25 * n - 10) * n - 55;
      if (verze >= 7) r -= 36;
    }
    return r;
  }

  function datovychSlov(verze) {
    return Math.floor(rawModuly(verze) / 8) - ECC_BLOKU[verze] * POCET_BLOKU[verze];
  }

  // GF(2^8) with the QR polynomial 0x11D.
  function nasob(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11D);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }

  function delitel(stupen) {
    var r = [];
    for (var i = 0; i < stupen - 1; i++) r.push(0);
    r.push(1);
    var koren = 1;
    for (i = 0; i < stupen; i++) {
      for (var j = 0; j < r.length; j++) {
        r[j] = nasob(r[j], koren);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      koren = nasob(koren, 0x02);
    }
    return r;
  }

  function zbytek(data, del) {
    var r = del.map(function () { return 0; });
    data.forEach(function (b) {
      var faktor = b ^ r.shift();
      r.push(0);
      del.forEach(function (c, i) { r[i] ^= nasob(c, faktor); });
    });
    return r;
  }

  function kodovani(text) {
    var bajty = Array.prototype.slice.call(new TextEncoder().encode(String(text)));
    var verze = 1;
    while (verze <= MAX_VERZE && 4 + 8 + bajty.length * 8 > datovychSlov(verze) * 8) verze++;
    if (verze > MAX_VERZE) throw new Error("QR: text je pro štítek příliš dlouhý");
    var bity = [];
    function pridej(hodnota, delka) {
      for (var i = delka - 1; i >= 0; i--) bity.push((hodnota >>> i) & 1);
    }
    pridej(4, 4);                 // byte mode
    pridej(bajty.length, 8);      // character count (versions 1–9)
    bajty.forEach(function (b) { pridej(b, 8); });
    var kapacita = datovychSlov(verze) * 8;
    pridej(0, Math.min(4, kapacita - bity.length));
    pridej(0, (8 - bity.length % 8) % 8);
    for (var vypln = 0xEC; bity.length < kapacita; vypln ^= 0xEC ^ 0x11) pridej(vypln, 8);
    var slova = [];
    for (var i = 0; i < bity.length; i += 8) {
      var b = 0;
      for (var j = 0; j < 8; j++) b = (b << 1) | bity[i + j];
      slova.push(b);
    }
    return { verze: verze, slova: slova };
  }

  function sOpravou(verze, data) {
    var bloku = POCET_BLOKU[verze], ecc = ECC_BLOKU[verze];
    var raw = Math.floor(rawModuly(verze) / 8);
    var kratkych = bloku - raw % bloku;
    var kratka = Math.floor(raw / bloku);
    var del = delitel(ecc);
    var bloky = [];
    var k = 0;
    for (var i = 0; i < bloku; i++) {
      var d = data.slice(k, k + kratka - ecc + (i < kratkych ? 0 : 1));
      k += d.length;
      var e = zbytek(d, del);
      if (i < kratkych) d.push(0);
      bloky.push(d.concat(e));
    }
    var vysledek = [];
    for (i = 0; i < bloky[0].length; i++) {
      for (var j = 0; j < bloky.length; j++) {
        if (i !== kratka - ecc || j >= kratkych) vysledek.push(bloky[j][i]);
      }
    }
    return vysledek;
  }

  function Matice(verze) {
    this.n = verze * 4 + 17;
    this.m = [];
    this.fn = [];
    for (var y = 0; y < this.n; y++) {
      this.m.push(new Array(this.n).fill(false));
      this.fn.push(new Array(this.n).fill(false));
    }
  }
  Matice.prototype.nastav = function (x, y, tmavy) {
    this.m[y][x] = tmavy;
    this.fn[y][x] = true;
  };

  function hledaci(q, cx, cy) {
    for (var dy = -4; dy <= 4; dy++) {
      for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        var x = cx + dx, y = cy + dy;
        if (x >= 0 && x < q.n && y >= 0 && y < q.n) q.nastav(x, y, d !== 2 && d !== 4);
      }
    }
  }

  function formatBity(q, maska) {
    var data = (0 << 3) | maska;   // level M = 00
    var rem = data;
    for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var bity = ((data << 10) | rem) ^ 0x5412;
    var bit = function (k) { return ((bity >>> k) & 1) !== 0; };
    var n = q.n;
    for (i = 0; i <= 5; i++) q.nastav(8, i, bit(i));
    q.nastav(8, 7, bit(6));
    q.nastav(8, 8, bit(7));
    q.nastav(7, 8, bit(8));
    for (i = 9; i < 15; i++) q.nastav(14 - i, 8, bit(i));
    for (i = 0; i < 8; i++) q.nastav(n - 1 - i, 8, bit(i));
    for (i = 8; i < 15; i++) q.nastav(8, n - 15 + i, bit(i));
    q.nastav(8, n - 8, true);
  }

  function vzory(q) {
    var n = q.n;
    for (var i = 0; i < n; i++) {
      q.nastav(6, i, i % 2 === 0);
      q.nastav(i, 6, i % 2 === 0);
    }
    hledaci(q, 3, 3);
    hledaci(q, n - 4, 3);
    hledaci(q, 3, n - 4);
    if (n > 21) {
      // Versions 2–6 have one alignment pattern (the other positions sit on finders).
      var p = n - 7;
      for (var dy = -2; dy <= 2; dy++) {
        for (var dx = -2; dx <= 2; dx++) q.nastav(p + dx, p + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
    formatBity(q, 0);
  }

  function data(q, slova) {
    var n = q.n, i = 0, bitu = slova.length * 8;
    for (var prava = n - 1; prava >= 1; prava -= 2) {
      if (prava === 6) prava = 5;
      for (var v = 0; v < n; v++) {
        for (var j = 0; j < 2; j++) {
          var x = prava - j;
          var nahoru = ((prava + 1) & 2) === 0;
          var y = nahoru ? n - 1 - v : v;
          if (!q.fn[y][x] && i < bitu) {
            q.m[y][x] = ((slova[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
            i++;
          }
        }
      }
    }
  }

  function maskuj(q, maska) {
    for (var y = 0; y < q.n; y++) {
      for (var x = 0; x < q.n; x++) {
        if (q.fn[y][x]) continue;
        var obrat;
        switch (maska) {
          case 0: obrat = (x + y) % 2 === 0; break;
          case 1: obrat = y % 2 === 0; break;
          case 2: obrat = x % 3 === 0; break;
          case 3: obrat = (x + y) % 3 === 0; break;
          case 4: obrat = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: obrat = (x * y) % 2 + (x * y) % 3 === 0; break;
          case 6: obrat = ((x * y) % 2 + (x * y) % 3) % 2 === 0; break;
          default: obrat = ((x + y) % 2 + (x * y) % 3) % 2 === 0;
        }
        if (obrat) q.m[y][x] = !q.m[y][x];
      }
    }
  }

  // Penalty of ISO/IEC 18004 §7.8.3 (runs, 2×2 blocks, finder-like
  // patterns, dark/light balance) — only picks the mask; any mask reads.
  function pridejHistorii(delka, h, n) {
    if (h[0] === 0) delka += n;
    h.pop();
    h.unshift(delka);
  }
  function vzoryHledace(h) {
    var k = h[1];
    var jadro = k > 0 && h[2] === k && h[3] === k * 3 && h[4] === k && h[5] === k;
    return (jadro && h[0] >= k * 4 && h[6] >= k ? 1 : 0) + (jadro && h[6] >= k * 4 && h[0] >= k ? 1 : 0);
  }
  function ukonciRadu(barva, delka, h, n) {
    if (barva) {
      pridejHistorii(delka, h, n);
      delka = 0;
    }
    delka += n;
    pridejHistorii(delka, h, n);
    return vzoryHledace(h);
  }

  function penalizace(q) {
    var n = q.n, m = q.m, vysledek = 0, x, y;
    for (var smer = 0; smer < 2; smer++) {
      for (var a = 0; a < n; a++) {
        var barva = false, delka = 0, h = [0, 0, 0, 0, 0, 0, 0];
        for (var b = 0; b < n; b++) {
          var modul = smer === 0 ? m[a][b] : m[b][a];
          if (modul === barva) {
            delka++;
            if (delka === 5) vysledek += 3;
            else if (delka > 5) vysledek++;
          } else {
            pridejHistorii(delka, h, n);
            if (!barva) vysledek += vzoryHledace(h) * 40;
            barva = modul;
            delka = 1;
          }
        }
        vysledek += ukonciRadu(barva, delka, h, n) * 40;
      }
    }
    for (y = 0; y < n - 1; y++) {
      for (x = 0; x < n - 1; x++) {
        var c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) vysledek += 3;
      }
    }
    var tmavych = 0;
    m.forEach(function (r) { r.forEach(function (bit) { if (bit) tmavych++; }); });
    var celkem = n * n;
    vysledek += (Math.ceil(Math.abs(tmavych * 20 - celkem * 10) / celkem) - 1) * 10;
    return vysledek;
  }

  function matice(text) {
    var k = kodovani(text);
    var q = new Matice(k.verze);
    vzory(q);
    data(q, sOpravou(k.verze, k.slova));
    var nejlepsi = 0, nejmene = Infinity;
    for (var maska = 0; maska < 8; maska++) {
      maskuj(q, maska);
      formatBity(q, maska);
      var p = penalizace(q);
      if (p < nejmene) {
        nejmene = p;
        nejlepsi = maska;
      }
      maskuj(q, maska);   // XOR again = undo
    }
    maskuj(q, nejlepsi);
    formatBity(q, nejlepsi);
    return { n: q.n, moduly: q.m, verze: k.verze };
  }

  var NS = "http://www.w3.org/2000/svg";

  function svg(text, volby) {
    volby = volby || {};
    var q = matice(text);
    var okraj = 4;
    var rozmer = q.n + 2 * okraj;
    var d = [];
    for (var y = 0; y < q.n; y++) {
      for (var x = 0; x < q.n; x++) {
        if (q.moduly[y][x]) d.push("M" + (x + okraj) + " " + (y + okraj) + "h1v1h-1z");
      }
    }
    var el = document.createElementNS(NS, "svg");
    el.setAttribute("viewBox", "0 0 " + rozmer + " " + rozmer);
    el.setAttribute("width", String(volby.velikost || 160));
    el.setAttribute("height", String(volby.velikost || 160));
    el.setAttribute("role", "img");
    if (volby.popis) el.setAttribute("aria-label", volby.popis);
    el.setAttribute("shape-rendering", "crispEdges");
    var cesta = document.createElementNS(NS, "path");
    cesta.setAttribute("d", d.join(""));
    cesta.setAttribute("fill", "currentColor");
    el.appendChild(cesta);
    return el;
  }

  window.GatelogQR = { svg: svg, matice: matice };
})();
