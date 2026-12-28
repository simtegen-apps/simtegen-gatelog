import "../../../zamek.js";
// /api/vrata/:id — one gate with its client and service history.
//
// GET    → {vrata: {..., klient: {...}, pripomenuto, lze_poslat, bez_odeslani}, servisy: [{id, datum, druh, vysledek, technik}]}
//          (pripomenuto = when the reminder for THIS term went; lze_poslat = it can go now;
//           bez_odeslani = the client's address is invented, a reminder is only recorded)
// PUT    {klient_id?, oznaceni, druh, adresa, vyrobce_pohonu, model_pohonu,
//         vyrobni_cislo, rok_montaze, interval_mesicu, posledni_servis?} → {vrata}
// DELETE → soft delete; /api/vrata/:id/obnovit takes it back with its history.

import { json, ted } from "../../../spolecne.js";
import { vyzadujPredplatne } from "../../../predplatne.js";
import {
  chyba, cisloId, ctiTelo, hraniceTerminu, lzePoslat, nenalezeno, prepocitejTermin, vrataZTela,
  vymyslenaAdresa,
} from "../../../gatelog.js";

async function nactiVrata(env, uzivatelId, id) {
  return env.DB.prepare(
    "SELECT v.id, v.oznaceni, v.druh, v.adresa, v.vyrobce_pohonu, v.model_pohonu, v.vyrobni_cislo, " +
    "v.rok_montaze, v.interval_mesicu, v.posledni_servis_pred, v.pristi_servis, v.stitek_kod, v.klient_id, " +
    "k.nazev AS klient_nazev, k.telefon AS klient_telefon, k.email AS klient_email, " +
    "k.posilat_pripominky AS klient_posilat, k.jazyk AS klient_jazyk, " +
    "(SELECT MAX(p.odeslano) FROM pripominky_servisu p WHERE p.uzivatel_id = v.uzivatel_id " +
    "AND p.vrata_id = v.id AND p.termin = v.pristi_servis) AS pripomenuto " +
    "FROM vrata v JOIN klienti k ON k.id = v.klient_id AND k.uzivatel_id = v.uzivatel_id " +
    "WHERE v.id = ? AND v.uzivatel_id = ? AND v.smazano IS NULL AND k.smazano IS NULL"
  ).bind(id, uzivatelId).first();
}

export async function onRequestGet(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const v = await nactiVrata(env, data.uzivatel.id, id);
  if (!v) return nenalezeno();
  const servisy = await env.DB.prepare(
    "SELECT id, datum, druh, vysledek, technik FROM servisy " +
    "WHERE vrata_id = ? AND uzivatel_id = ? AND smazano IS NULL ORDER BY datum DESC, id DESC LIMIT 200"
  ).bind(id, data.uzivatel.id).all();
  const vrata = {
    id: v.id, oznaceni: v.oznaceni, druh: v.druh, adresa: v.adresa, vyrobce_pohonu: v.vyrobce_pohonu,
    model_pohonu: v.model_pohonu, vyrobni_cislo: v.vyrobni_cislo, rok_montaze: v.rok_montaze,
    interval_mesicu: v.interval_mesicu, posledni_servis_pred: v.posledni_servis_pred,
    pristi_servis: v.pristi_servis, stitek_kod: v.stitek_kod, pripomenuto: v.pripomenuto || null,
    lze_poslat: Boolean(v.pristi_servis) && v.pristi_servis < hraniceTerminu()
      && lzePoslat({ email: v.klient_email, posilat_pripominky: v.klient_posilat, pripomenuto: v.pripomenuto }),
    bez_odeslani: vymyslenaAdresa(v.klient_email),
    klient: { id: v.klient_id, nazev: v.klient_nazev, telefon: v.klient_telefon, email: v.klient_email,
      posilat_pripominky: v.klient_posilat, jazyk: v.klient_jazyk },
  };
  return json({ vrata, servisy: servisy.results });
}

export async function onRequestPut(context) {
  const { env, data, params, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const telo = await ctiTelo(request);
  if (!telo) return chyba("format", "Neplatný požadavek.", 400);
  const v = vrataZTela(telo);
  if (v.odpoved) return v.odpoved;
  const puvodni = await nactiVrata(env, data.uzivatel.id, id);
  if (!puvodni) return nenalezeno();
  let klientId = puvodni.klient_id;
  const novyKlient = cisloId(telo.klient_id);
  if (novyKlient && novyKlient !== klientId) {
    const k = await env.DB.prepare(
      "SELECT id FROM klienti WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
    ).bind(novyKlient, data.uzivatel.id).first();
    if (!k) return chyba("klient_neznamy", "Vyberte klienta ze seznamu.");
    klientId = novyKlient;
  }
  const h = v.hodnoty;
  // posledni_servis only when the form sends it: an edit of the drive must
  // not forget the date of the last service before the book.
  const posledni = Object.prototype.hasOwnProperty.call(telo, "posledni_servis") ? h.posledni
    : puvodni.posledni_servis_pred;
  await env.DB.prepare(
    "UPDATE vrata SET klient_id = ?, oznaceni = ?, druh = ?, adresa = ?, vyrobce_pohonu = ?, model_pohonu = ?, " +
    "vyrobni_cislo = ?, rok_montaze = ?, interval_mesicu = ?, posledni_servis_pred = ? " +
    "WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
  ).bind(klientId, h.oznaceni, h.druh, h.adresa, h.vyrobce, h.model, h.vyrobniCislo, h.rok, h.interval,
    posledni, id, data.uzivatel.id).run();
  const pristi = await prepocitejTermin(env, data.uzivatel.id, id);
  return json({ vrata: { id, klient_id: klientId, oznaceni: h.oznaceni, pristi_servis: pristi } });
}

export async function onRequestDelete(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const vysledek = await env.DB.prepare(
    "UPDATE vrata SET smazano = ? WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
  ).bind(ted(), id, data.uzivatel.id).run();
  if (!vysledek.meta || !vysledek.meta.changes) return nenalezeno();
  return json({ stav: "smazano", id });
}
