import "../../../../zamek.js";
// POST /api/vrata/:id/obnovit — take back a deleted gate with its history
// (its services were never touched), within 30 days.

import { json } from "../../../../spolecne.js";
import { vyzadujPredplatne } from "../../../../predplatne.js";
import { cisloId, nenalezeno } from "../../../../gatelog.js";

export async function onRequestPost(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const vysledek = await env.DB.prepare(
    "UPDATE vrata SET smazano = NULL WHERE id = ? AND uzivatel_id = ? AND smazano IS NOT NULL"
  ).bind(id, data.uzivatel.id).run();
  if (!vysledek.meta || !vysledek.meta.changes) return nenalezeno();
  return json({ stav: "obnoveno", id });
}
