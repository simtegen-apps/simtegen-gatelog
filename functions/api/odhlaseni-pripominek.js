// GET /api/odhlaseni-pripominek?t=OTISK — a reminder recipient opts out.
//
// PUBLIC (manifest verejna_api): the recipient is the client of one of our
// customers and has no account. The link in every reminder leads to our
// page web/odhlaseni.html, whose button calls this — a mail scanner that
// opens the link does not run the button, so it does not opt anyone out.
//
// Why a GET that records: the template allows a product's public endpoint
// to read only (no POST without an account). What it records is harmless
// and bounded: the token is the SHA-256 digest of the address (the address
// itself never travels or is stored), recording it only STOPS reminders to
// that address, and it is idempotent. Bounded like the template's public
// writes: per network address and hour, and new rows per product and day,
// both counted in D1 (ochrana.js vLimitu). Digests older than 5 years go.
//
// → {stav: "odhlaseno"}

import { json, ted } from "../../spolecne.js";
import { adresaKlienta, vLimitu } from "../../ochrana.js";
import { chyba, OTISK_ADRESY } from "../../gatelog.js";

const LIMIT_IP_HODINA = 30;
const NOVYCH_ZA_DEN = 2000;
const UCHOVAT_S = 5 * 365 * 86400;
const BEZ_CACHE = { "Cache-Control": "no-store" };

export async function onRequestGet(context) {
  const { env, request } = context;
  const t = String(new URL(request.url).searchParams.get("t") || "").trim().toLowerCase();
  if (!OTISK_ADRESY.test(t)) {
    return chyba("odkaz_neplatny", "Odkaz pro odhlášení není platný.", 404);
  }
  if (!(await vLimitu(env, "odhlaseni_ip", adresaKlienta(request, env), LIMIT_IP_HODINA, 3600))) {
    return chyba("moc_pokusu", "Příliš mnoho pokusů. Zkuste to prosím za hodinu.", 429);
  }
  // mimo-uzivatele: odhlášení příjemce platí pro všechny účty, řádek nepatří žádnému účtu
  const uz = await env.DB.prepare("SELECT 1 AS x FROM odhlasene_adresy WHERE otisk = ?").bind(t).first();
  if (uz) return json({ stav: "odhlaseno" }, 200, BEZ_CACHE);
  if (!(await vLimitu(env, "odhlaseni_den", "vse", NOVYCH_ZA_DEN, 86400))) {
    return chyba("moc_pokusu", "Příliš mnoho pokusů. Zkuste to prosím zítra.", 429);
  }
  const nyni = ted();
  // mimo-uzivatele: odhlášení příjemce platí pro všechny účty, řádek nepatří žádnému účtu
  await env.DB.prepare("INSERT OR IGNORE INTO odhlasene_adresy (otisk, vytvoreno) VALUES (?, ?)").bind(t, nyni).run();
  // mimo-uzivatele: úklid otisků starších 5 let, týká se všech řádků tabulky
  await env.DB.prepare("DELETE FROM odhlasene_adresy WHERE vytvoreno < ?").bind(nyni - UCHOVAT_S).run();
  return json({ stav: "odhlaseno" }, 200, BEZ_CACHE);
}
