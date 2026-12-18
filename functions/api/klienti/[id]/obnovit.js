import "../../../../zamek.js";
// POST /api/klienti/:id/obnovit — take back a deleted client and the gates
// that went with them (the same deletion timestamp), within 30 days.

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
  const klient = await env.DB.prepare(
    "SELECT smazano FROM klienti WHERE id = ? AND uzivatel_id = ? AND smazano IS NOT NULL"
  ).bind(id, data.uzivatel.id).first();
  if (!klient) return nenalezeno();
  await env.DB.batch([
    env.DB.prepare(
      "UPDATE vrata SET smazano = NULL WHERE klient_id = ? AND uzivatel_id = ? AND smazano = ?"
    ).bind(id, data.uzivatel.id, klient.smazano),
    env.DB.prepare(
      "UPDATE klienti SET smazano = NULL WHERE id = ? AND uzivatel_id = ?"
    ).bind(id, data.uzivatel.id),
  ]);
  return json({ stav: "obnoveno", id });
}
