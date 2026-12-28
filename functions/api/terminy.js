import "../../zamek.js";
// GET /api/terminy — the main screen: whom to remind of a service now.
//
// → {po_terminu, tento_mesic, pristi_mesic: [radek], k_pripomenuti,
//    k_odeslani: {emailu, vrat, klienti: [{nazev, vrat}], bez_odeslani}, bez_emailu,
//    pruvodce: {firma, vrata, servis}, posledni_pripominky: [...]}
// k_pripomenuti = the big number = k_odeslani.vrat: exactly the gates that
// "Odeslat připomínky" covers, next month's included.
// bez_odeslani = all of them have invented addresses (sample data): reminders
// are only recorded, so the firm's details are not needed.
// radek = {vrata_id, oznaceni, adresa, pristi_servis, klient_id, klient,
//          telefon, ma_email, pripomenuto, lze_poslat}

import { json } from "../../spolecne.js";
import { vyzadujPredplatne } from "../../predplatne.js";
import { hraniceTerminu, lzePoslat, SQL_TERMINY, vymyslenaAdresa, zacatekMesice } from "../../gatelog.js";

export async function onRequestGet(context) {
  const { env, data } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const ucet = data.uzivatel.id;
  const radky = (await env.DB.prepare(SQL_TERMINY).bind(ucet, hraniceTerminu()).all()).results;

  // Overdue = before today; this month = from today to the month's end.
  const pristiOd = zacatekMesice(1);
  const dnesStart = Math.floor(Date.now() / 86400000) * 86400;
  const po = [], tento = [], pristi = [];
  const klienti = new Map();
  let bezEmailu = 0, bezOdeslani = true;
  for (const r of radky) {
    const radek = {
      vrata_id: r.vrata_id, oznaceni: r.oznaceni, adresa: r.adresa, pristi_servis: r.pristi_servis,
      klient_id: r.klient_id, klient: r.klient, telefon: r.telefon, ma_email: Boolean(r.email),
      pripomenuto: r.pripomenuto || null, lze_poslat: lzePoslat(r),
    };
    if (r.pristi_servis < dnesStart) po.push(radek);
    else if (r.pristi_servis < pristiOd) tento.push(radek);
    else pristi.push(radek);
    if (radek.lze_poslat) {
      const k = klienti.get(r.klient_id) || { nazev: r.klient, vrat: 0 };
      k.vrat += 1;
      klienti.set(r.klient_id, k);
      bezOdeslani = bezOdeslani && vymyslenaAdresa(r.email);
    } else if (!r.email && !r.pripomenuto) {
      bezEmailu += 1;
    }
  }
  const [firma, vrata, servis, posledni] = await env.DB.batch([
    env.DB.prepare("SELECT nazev, telefon, email_odpovedi FROM firma WHERE uzivatel_id = ?").bind(ucet),
    env.DB.prepare("SELECT COUNT(*) AS n FROM vrata WHERE uzivatel_id = ? AND smazano IS NULL").bind(ucet),
    env.DB.prepare("SELECT COUNT(*) AS n FROM servisy WHERE uzivatel_id = ? AND smazano IS NULL").bind(ucet),
    env.DB.prepare(
      "SELECT p.odeslano, k.nazev AS klient, COUNT(*) AS vrat FROM pripominky_servisu p " +
      "JOIN klienti k ON k.id = p.klient_id AND k.uzivatel_id = p.uzivatel_id " +
      "WHERE p.uzivatel_id = ? GROUP BY p.klient_id, p.odeslano ORDER BY p.odeslano DESC LIMIT 5"
    ).bind(ucet),
  ]);
  const f = firma.results[0] || null;
  const vrat = [...klienti.values()].reduce((s, k) => s + k.vrat, 0);
  return json({
    po_terminu: po,
    tento_mesic: tento,
    pristi_mesic: pristi,
    k_pripomenuti: vrat,
    k_odeslani: { emailu: klienti.size, vrat, klienti: [...klienti.values()].slice(0, 50),
      bez_odeslani: bezOdeslani },
    bez_emailu: bezEmailu,
    pruvodce: {
      // Name and phone sign the reminder (pripominky.js needs both).
      firma: Boolean(f && f.nazev && f.telefon),
      vrata: Number(vrata.results[0].n) > 0,
      servis: Number(servis.results[0].n) > 0,
    },
    posledni_pripominky: posledni.results,
  });
}
