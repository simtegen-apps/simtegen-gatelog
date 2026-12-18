import "../../../zamek.js";
// /api/klienti — the service firm's clients (an SVJ, a company, a household).
//
// GET  → {klienti: [{id, nazev, email, telefon, posilat_pripominky, jazyk, poznamka, vrat}]}
// POST {nazev, email?, telefon?, posilat_pripominky?, jazyk?, poznamka?} → {id}

import { json } from "../../../spolecne.js";
import { vyzadujPredplatne } from "../../../predplatne.js";
import { chyba, ctiTelo, klientZTela, uklid } from "../../../gatelog.js";

const MAX_KLIENTU = 5000;

export async function onRequestGet(context) {
  const { env, data } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const radky = await env.DB.prepare(
    "SELECT k.id, k.nazev, k.email, k.telefon, k.posilat_pripominky, k.jazyk, k.poznamka, " +
    "(SELECT COUNT(*) FROM vrata v WHERE v.uzivatel_id = k.uzivatel_id AND v.klient_id = k.id " +
    "AND v.smazano IS NULL) AS vrat FROM klienti k WHERE k.uzivatel_id = ? AND k.smazano IS NULL " +
    "ORDER BY k.nazev COLLATE NOCASE LIMIT 2000"
  ).bind(data.uzivatel.id).all();
  return json({ klienti: radky.results });
}

export async function onRequestPost(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const telo = await ctiTelo(request);
  if (!telo) return chyba("format", "Neplatný požadavek.", 400);
  const k = klientZTela(telo);
  if (k.odpoved) return k.odpoved;
  const pocet = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM klienti WHERE uzivatel_id = ?"
  ).bind(data.uzivatel.id).first();
  if (pocet && pocet.n >= MAX_KLIENTU) return chyba("limit", "V evidenci je příliš mnoho klientů.", 429);
  const h = k.hodnoty;
  const radek = await env.DB.prepare(
    "INSERT INTO klienti (uzivatel_id, nazev, email, telefon, posilat_pripominky, jazyk, poznamka) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id"
  ).bind(data.uzivatel.id, h.nazev, h.email, h.telefon, h.posilat, h.jazyk, h.poznamka).first();
  await uklid(env, data.uzivatel.id);
  return json({ id: radek.id });
}
