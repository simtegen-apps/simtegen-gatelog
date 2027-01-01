import "../../../zamek.js";
// /api/vrata — the gates in the service book.
//
// GET ?hledat= → {vrata: [...], klienti: [{id, nazev, telefon, email, vrat}]}
//               gates with their client's name; clients also without a gate
//               (the list groups gates by client)
// POST {klient_id | klient: {nazev, email, telefon, jazyk, posilat_pripominky},
//       oznaceni, druh, adresa, vyrobce_pohonu, model_pohonu, vyrobni_cislo,
//       rok_montaze, interval_mesicu, posledni_servis?,
//       klient_email?, klient_telefon?}
//   → {id, stitek_kod, klient_id, pristi_servis}
//   klient_email and klient_telefon go with klient_id and fill in only what
//   the client does not have yet. A name alone is always a new client: two
//   people of the same name are never joined.

import { json } from "../../../spolecne.js";
import { vyzadujPredplatne } from "../../../predplatne.js";
import {
  chyba, cisloId, ctiTelo, klientZTela, novyKodStitku, prepocitejTermin, text, uklid, vrataZTela,
} from "../../../gatelog.js";

const MAX_VRAT = 10000;

export async function onRequestGet(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const hledat = text(new URL(request.url).searchParams.get("hledat"), 80);
  const vzor = hledat ? `%${hledat}%` : "%";
  const vrata = await env.DB.prepare(
    "SELECT v.id, v.oznaceni, v.druh, v.adresa, v.vyrobce_pohonu, v.model_pohonu, v.pristi_servis, " +
    "v.interval_mesicu, v.klient_id, k.nazev AS klient FROM vrata v " +
    "JOIN klienti k ON k.id = v.klient_id AND k.uzivatel_id = v.uzivatel_id " +
    "WHERE v.uzivatel_id = ? AND v.smazano IS NULL AND k.smazano IS NULL AND (v.oznaceni LIKE ? " +
    "OR k.nazev LIKE ? OR IFNULL(v.adresa, '') LIKE ? OR IFNULL(v.vyrobce_pohonu, '') LIKE ?) " +
    "ORDER BY k.nazev COLLATE NOCASE, v.oznaceni COLLATE NOCASE LIMIT 2000"
  ).bind(data.uzivatel.id, vzor, vzor, vzor, vzor).all();
  const klienti = await env.DB.prepare(
    "SELECT k.id, k.nazev, k.telefon, k.email, k.posilat_pripominky, k.jazyk, " +
    "(SELECT COUNT(*) FROM vrata v WHERE v.uzivatel_id = k.uzivatel_id AND v.klient_id = k.id " +
    "AND v.smazano IS NULL) AS vrat FROM klienti k WHERE k.uzivatel_id = ? AND k.smazano IS NULL " +
    "ORDER BY k.nazev COLLATE NOCASE LIMIT 2000"
  ).bind(data.uzivatel.id).all();
  return json({ vrata: vrata.results, klienti: klienti.results });
}

export async function onRequestPost(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const telo = await ctiTelo(request);
  if (!telo) return chyba("format", "Neplatný požadavek.", 400);
  const v = vrataZTela(telo);
  if (v.odpoved) return v.odpoved;
  const pocet = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM vrata WHERE uzivatel_id = ?"
  ).bind(data.uzivatel.id).first();
  if (pocet && pocet.n >= MAX_VRAT) return chyba("limit", "V evidenci je příliš mnoho vrat.", 429);

  // The client: an existing one of this account, or a new one in one step.
  let klientId = cisloId(telo.klient_id);
  if (klientId) {
    const k = await env.DB.prepare(
      "SELECT nazev FROM klienti WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
    ).bind(klientId, data.uzivatel.id).first();
    if (!k) return chyba("klient_neznamy", "Vyberte klienta ze seznamu.");
    const d = klientZTela({ nazev: k.nazev, email: telo.klient_email, telefon: telo.klient_telefon });
    if (d.odpoved) return d.odpoved;
    if (d.hodnoty.email || d.hodnoty.telefon) {
      await env.DB.prepare(
        "UPDATE klienti SET email = COALESCE(NULLIF(email, ''), ?), telefon = COALESCE(NULLIF(telefon, ''), ?) " +
        "WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
      ).bind(d.hodnoty.email, d.hodnoty.telefon, klientId, data.uzivatel.id).run();
    }
  } else if (telo.klient && typeof telo.klient === "object") {
    const k = klientZTela(telo.klient);
    if (k.odpoved) return k.odpoved;
    const h = k.hodnoty;
    const radek = await env.DB.prepare(
      "INSERT INTO klienti (uzivatel_id, nazev, email, telefon, posilat_pripominky, jazyk, poznamka) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id"
    ).bind(data.uzivatel.id, h.nazev, h.email, h.telefon, h.posilat, h.jazyk, h.poznamka).first();
    klientId = radek.id;
  } else {
    return chyba("klient_nazev", "Vyberte klienta, nebo vyplňte nového.");
  }

  const h = v.hodnoty;
  let vlozeno = null;
  // The label code is random; a clash with another gate is astronomically
  // rare, but UNIQUE would refuse it — then a new code.
  for (let pokus = 0; pokus < 4 && !vlozeno; pokus++) {
    try {
      vlozeno = await env.DB.prepare(
        "INSERT INTO vrata (uzivatel_id, klient_id, oznaceni, druh, adresa, vyrobce_pohonu, model_pohonu, " +
        "vyrobni_cislo, rok_montaze, interval_mesicu, posledni_servis_pred, stitek_kod) " +
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id, stitek_kod"
      ).bind(data.uzivatel.id, klientId, h.oznaceni, h.druh, h.adresa, h.vyrobce, h.model, h.vyrobniCislo,
        h.rok, h.interval, h.posledni, novyKodStitku()).first();
    } catch {
      vlozeno = null;
    }
  }
  if (!vlozeno) return chyba("ulozeni", "Vrata se nepodařilo uložit. Zkuste to znovu.", 503);
  const pristi = await prepocitejTermin(env, data.uzivatel.id, vlozeno.id);
  await uklid(env, data.uzivatel.id);
  return json({ id: vlozeno.id, stitek_kod: vlozeno.stitek_kod, klient_id: klientId, pristi_servis: pristi });
}
