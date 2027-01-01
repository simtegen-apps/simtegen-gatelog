import "../../../zamek.js";
// POST /api/servisy — write a service record (the protocol) for a gate.
//
// {vrata_id, datum?, druh?, technik?, body?: {bod: "ok"|"zavada"|"nehodnoceno"},
//  zavady?, vysledek?} → {id, pristi_servis}
// A missing item counts as "nehodnoceno". `vysledek` may be left out only
// when every item is "ok": the record never claims a result nobody chose.
// The next inspection of the gate is recomputed from it at once.

import { json } from "../../../spolecne.js";
import { vyzadujPredplatne } from "../../../predplatne.js";
import {
  chyba, cisloId, ctiTelo, den, dnes, DRUHY_SERVISU, KONTROLNI_BODY, prepocitejTermin, STAVY_BODU, text,
  uklid, VYSLEDKY, zitra,
} from "../../../gatelog.js";

const MAX_SERVISU = 50000;

export async function onRequestPost(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const telo = await ctiTelo(request);
  if (!telo) return chyba("format", "Neplatný požadavek.", 400);
  const vrataId = cisloId(telo.vrata_id);
  const vrata = vrataId ? await env.DB.prepare(
    "SELECT id FROM vrata WHERE id = ? AND uzivatel_id = ? AND smazano IS NULL"
  ).bind(vrataId, data.uzivatel.id).first() : null;
  if (!vrata) return chyba("nenalezeno", "Tato vrata v evidenci nejsou.", 404);

  let datum = den(telo.datum);
  if (datum === undefined) return chyba("datum_neplatne", "Datum zadejte ve tvaru den, měsíc a rok.");
  if (datum === null) datum = dnes();
  if (datum > zitra()) return chyba("datum_budouci", "Datum servisu nesmí být v budoucnu.");
  const druh = DRUHY_SERVISU.includes(telo.druh) ? telo.druh : "prohlidka";

  const body = {};
  const zdroj = telo.body && typeof telo.body === "object" ? telo.body : {};
  for (const bod of KONTROLNI_BODY) {
    body[bod] = STAVY_BODU.includes(zdroj[bod]) ? zdroj[bod] : "nehodnoceno";
  }
  const zavady = text(telo.zavady, 2000);
  const vseOk = Object.values(body).every((s) => s === "ok");
  const vysledek = VYSLEDKY.includes(telo.vysledek) ? telo.vysledek : (vseOk ? "vyhovuje" : null);
  if (!vysledek) return chyba("vysledek_chybi", "Vyberte výsledek.");
  if (Object.values(body).includes("zavada") && !zavady && vysledek !== "vyhovuje") {
    return chyba("zavady_popis", "Popište zjištěné závady.");
  }

  const pocet = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM servisy WHERE uzivatel_id = ?"
  ).bind(data.uzivatel.id).first();
  if (pocet && pocet.n >= MAX_SERVISU) return chyba("limit", "V evidenci je příliš mnoho servisů.", 429);

  const radek = await env.DB.prepare(
    "INSERT INTO servisy (uzivatel_id, vrata_id, datum, druh, technik, body, zavady, vysledek) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id"
  ).bind(data.uzivatel.id, vrataId, datum, druh, text(telo.technik, 80), JSON.stringify(body), zavady,
    vysledek).first();
  const pristi = await prepocitejTermin(env, data.uzivatel.id, vrataId);
  await uklid(env, data.uzivatel.id);
  return json({ id: radek.id, vrata_id: vrataId, pristi_servis: pristi });
}
