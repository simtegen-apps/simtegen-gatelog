import "../../zamek.js";
// GET /api/stitek?k=KOD — the QR label on a gate, PUBLIC and read-only
// (manifest verejna_api). Whoever scans it (the client, an SVJ's manager, a
// technician) sees which gate it is, when it was last serviced, when the next
// inspection is due and whom to call — never the client's name, address or
// e-mail. The code is random (10 characters of 32, ~50 bits), so labels
// cannot be enumerated; requests per network address are limited anyway.
//
// With the firm's subscription expired the label shows only the firm's
// contact: the service book is the paid part.
//
// → {firma: {nazev, telefon, email}, vrata: {...} | null, omezeno}

import { json } from "../../spolecne.js";
import { stavPredplatneho } from "../../predplatne.js";
import { adresaKlienta, vLimitu } from "../../ochrana.js";
import { bezOdkazu, chyba, KOD_STITKU } from "../../gatelog.js";

const LIMIT_IP = 120;
const BEZ_CACHE = { "Cache-Control": "no-store" };

function neznamy() {
  return json({ chyba: "Tento štítek v evidenci není.", kod: "stitek_neznamy" }, 404, BEZ_CACHE);
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const kod = String(new URL(request.url).searchParams.get("k") || "").trim().toUpperCase();
  if (!KOD_STITKU.test(kod)) return neznamy();
  if (!(await vLimitu(env, "stitek_ip", adresaKlienta(request, env), LIMIT_IP, 3600))) {
    return chyba("moc_pokusu", "Příliš mnoho požadavků. Zkuste to prosím za chvíli.", 429);
  }
  // mimo-uzivatele: veřejný štítek se hledá podle náhodného kódu z QR, ne podle přihlášení
  const v = await env.DB.prepare(
    "SELECT v.id, v.uzivatel_id, v.oznaceni, v.druh, v.pristi_servis, v.posledni_servis_pred FROM vrata v " +
    "JOIN klienti k ON k.id = v.klient_id AND k.uzivatel_id = v.uzivatel_id " +
    "WHERE v.stitek_kod = ? AND v.smazano IS NULL AND k.smazano IS NULL"
  ).bind(kod).first();
  if (!v) return neznamy();
  const firma = await env.DB.prepare(
    "SELECT nazev, telefon, email_odpovedi FROM firma WHERE uzivatel_id = ?"
  ).bind(v.uzivatel_id).first();
  // Public page on our domain: the firm's free text without links (bezOdkazu),
  // like in the reminder e-mail.
  const kontakt = {
    nazev: (firma && bezOdkazu(firma.nazev, 120)) || null,
    telefon: (firma && firma.telefon) || null,
    email: (firma && firma.email_odpovedi) || null,
  };
  const predplatne = await stavPredplatneho(env, { id: v.uzivatel_id });
  if (predplatne.stav === "vyprselo") {
    return json({ firma: kontakt, vrata: null, omezeno: true }, 200, BEZ_CACHE);
  }
  const posledni = await env.DB.prepare(
    "SELECT datum, vysledek FROM servisy WHERE vrata_id = ? AND uzivatel_id = ? AND smazano IS NULL " +
    "ORDER BY datum DESC, id DESC LIMIT 1"
  ).bind(v.id, v.uzivatel_id).first();
  const dnes = Math.floor(Date.now() / 86400000) * 86400;
  return json({
    firma: kontakt,
    vrata: {
      oznaceni: bezOdkazu(v.oznaceni, 80),
      druh: v.druh,
      posledni_servis: posledni ? posledni.datum : (v.posledni_servis_pred || null),
      vysledek: posledni ? posledni.vysledek : null,
      pristi_servis: v.pristi_servis || null,
      po_terminu: Boolean(v.pristi_servis && v.pristi_servis < dnes),
    },
    omezeno: false,
  }, 200, BEZ_CACHE);
}
