import "../../../../zamek.js";
// POST /api/servisy/:id/obnovit — take back a deleted service record; the
// gate's next inspection is recomputed with it.

import { json } from "../../../../spolecne.js";
import { vyzadujPredplatne } from "../../../../predplatne.js";
import { cisloId, nenalezeno, prepocitejTermin } from "../../../../gatelog.js";

export async function onRequestPost(context) {
  const { env, data, params } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const id = cisloId(params.id);
  if (!id) return nenalezeno();
  const radek = await env.DB.prepare(
    "UPDATE servisy SET smazano = NULL WHERE id = ? AND uzivatel_id = ? AND smazano IS NOT NULL RETURNING vrata_id"
  ).bind(id, data.uzivatel.id).first();
  if (!radek) return nenalezeno();
  const pristi = await prepocitejTermin(env, data.uzivatel.id, radek.vrata_id);
  return json({ stav: "obnoveno", id, vrata_id: radek.vrata_id, pristi_servis: pristi });
}
