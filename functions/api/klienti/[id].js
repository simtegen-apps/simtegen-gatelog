import "../../../zamek.js";
// /api/klienti/:id — one client of the service firm.
//
// GET    → {klient}
// PUT    {nazev, email, telefon, posilat_pripominky, jazyk, poznamka} → {klient}
// DELETE → the client and their gates go at once (one timestamp), so
//          /api/klienti/:id/obnovit takes back exactly those.

import { json, ted } from "../../../spolecne.js";
import { vyzadujPredplatne } from "../../../predplatne.js";
import { chyba, cisloId, ctiTelo, klientZTela, nenalezeno } from "../../../gatelog.js";

export async function onRequestGet(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const klient = await env.DB.prepare(
    "SELECT id, nazev, email, telefon, posilat_pripominky, jazyk, poznamka FROM klienti " +
    "WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
  ).bind(id, data.uzivatel.id).first();
  if (!klient) return nenalezeno();
  return json({ klient });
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
  const k = klientZTela(telo);
  if (k.odpoved) return k.odpoved;
  const h = k.hodnoty;
  const vysledek = await env.DB.prepare(
    "UPDATE klienti SET nazev = ?, email = ?, telefon = ?, posilat_pripominky = ?, jazyk = ?, poznamka = ? " +
    "WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
  ).bind(h.nazev, h.email, h.telefon, h.posilat, h.jazyk, h.poznamka, id, data.uzivatel.id).run();
  if (!vysledek.meta || !vysledek.meta.changes) return nenalezeno();
  return json({ klient: { id, nazev: h.nazev, email: h.email, telefon: h.telefon,
    posilat_pripominky: h.posilat, jazyk: h.jazyk, poznamka: h.poznamka } });
}

export async function onRequestDelete(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const kdy = ted();
  const vysledky = await env.DB.batch([
    env.DB.prepare(
      "UPDATE klienti SET smazano = ? WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
    ).bind(kdy, id, data.uzivatel.id),
    env.DB.prepare(
      "UPDATE vrata SET smazano = ? WHERE klient_id = ? AND uzivatel_id = ? AND smazano IS NULL " +
      "AND EXISTS (SELECT 1 FROM klienti WHERE id = ? AND uzivatel_id = ? AND smazano = ?)"
    ).bind(kdy, id, data.uzivatel.id, id, data.uzivatel.id, kdy),
  ]);
  if (!vysledky[0].meta || !vysledky[0].meta.changes) return nenalezeno();
  return json({ stav: "smazano", id });
}
