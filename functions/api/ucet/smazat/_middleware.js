import "../../../../zamek.js";
// POST /api/ucet/smazat — Gatelog's tables first, one statement each, then
// the template's erasure (functions/api/ucet/smazat.js).
//
// Why: smazat.js deletes every table of the account in ONE batch. In local
// D1 (workerd, where the acceptance tests run) a batch that changes more
// than ~16 pages spills its journal into a temp file it cannot open
// (SQLITE_CANTOPEN) — an account with a firm, a sent reminder and a report
// is enough (build 29). With the product's six tables already empty the
// template's batch is small.
//
// Why here and not in functions/api/ucet/_middleware.js: that place belongs
// to the Google Play module (it asks Google before the erasure). Pages runs
// this deeper middleware after it, so the Play state is today's.
//
// Never before the template would refuse: an account with a Play purchase
// gets 409 zrus_play from smazat.js unless the body says {"play": "vim"} —
// then nothing of ours is deleted here and the template does it all.
// odhlasene_adresy stay: they belong to no account (manifest).

import { json } from "../../../../spolecne.js";

export async function onRequestPost(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return context.next(); // smazat.js answers 401
  const id = data.uzivatel.id;
  let vim = false;
  try {
    const telo = await request.clone().json();
    vim = Boolean(telo && telo.play === "vim");
  } catch {
    vim = false; // no body: the product's own button
  }
  const play = vim ? null : await env.DB.prepare(
    "SELECT 1 AS x FROM play_nakupy WHERE uzivatel_id = ? LIMIT 1"
  ).bind(id).first();
  try {
    if (!play) {
      await env.DB.prepare("DELETE FROM pripominky_servisu WHERE uzivatel_id = ?").bind(id).run();
      await env.DB.prepare("DELETE FROM odhlasovaci_odkazy WHERE uzivatel_id = ?").bind(id).run();
      await env.DB.prepare("DELETE FROM servisy WHERE uzivatel_id = ?").bind(id).run();
      await env.DB.prepare("DELETE FROM vrata WHERE uzivatel_id = ?").bind(id).run();
      await env.DB.prepare("DELETE FROM klienti WHERE uzivatel_id = ?").bind(id).run();
      await env.DB.prepare("DELETE FROM firma WHERE uzivatel_id = ?").bind(id).run();
    }
    return await context.next();
  } catch {
    // Part may be gone, the account stays; another tap finishes it.
    return json({ chyba: "Smazání účtu se nedokončilo. Zkuste to prosím znovu.", kod: "smazani_selhalo" }, 503);
  }
}
