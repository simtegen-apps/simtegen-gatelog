import "../../../zamek.js";
// /api/servisy/:id — one service record, as the printable protocol.
//
// GET    → {servis, vrata, klient, firma}
// DELETE → soft delete and the gate's next inspection recomputed;
//          /api/servisy/:id/obnovit takes it back.

import { json, ted } from "../../../spolecne.js";
import { vyzadujPredplatne } from "../../../predplatne.js";
import { cisloId, nenalezeno, prepocitejTermin } from "../../../gatelog.js";

function body(text) {
  try {
    const b = JSON.parse(text || "{}");
    return b && typeof b === "object" ? b : {};
  } catch {
    return {};
  }
}

export async function onRequestGet(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const r = await env.DB.prepare(
    "SELECT s.id, s.datum, s.druh, s.technik, s.body, s.zavady, s.vysledek, s.vrata_id, " +
    "v.oznaceni, v.druh AS vrata_druh, v.adresa, v.vyrobce_pohonu, v.model_pohonu, v.vyrobni_cislo, " +
    "v.rok_montaze, v.stitek_kod, k.nazev AS klient FROM servisy s " +
    "JOIN vrata v ON v.id = s.vrata_id AND v.uzivatel_id = s.uzivatel_id " +
    "JOIN klienti k ON k.id = v.klient_id AND k.uzivatel_id = s.uzivatel_id " +
    "WHERE s.id = ? AND s.uzivatel_id = ? AND s.smazano IS NULL AND v.smazano IS NULL"
  ).bind(id, data.uzivatel.id).first();
  if (!r) return nenalezeno();
  const firma = await env.DB.prepare(
    "SELECT nazev, telefon, email_odpovedi FROM firma WHERE uzivatel_id = ?"
  ).bind(data.uzivatel.id).first();
  return json({
    servis: { id: r.id, datum: r.datum, druh: r.druh, technik: r.technik, body: body(r.body),
      zavady: r.zavady, vysledek: r.vysledek },
    vrata: { id: r.vrata_id, oznaceni: r.oznaceni, druh: r.vrata_druh, adresa: r.adresa,
      vyrobce_pohonu: r.vyrobce_pohonu, model_pohonu: r.model_pohonu, vyrobni_cislo: r.vyrobni_cislo,
      rok_montaze: r.rok_montaze, stitek_kod: r.stitek_kod },
    klient: { nazev: r.klient },
    firma: firma || null,
  });
}

export async function onRequestDelete(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const radek = await env.DB.prepare(
    "UPDATE servisy SET smazano = ? WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL RETURNING vrata_id"
  ).bind(ted(), id, data.uzivatel.id).first();
  if (!radek) return nenalezeno();
  const pristi = await prepocitejTermin(env, data.uzivatel.id, radek.vrata_id);
  return json({ stav: "smazano", id, vrata_id: radek.vrata_id, pristi_servis: pristi });
}
