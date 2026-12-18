import "../../zamek.js";
// GET /api/odhlaseni-pripominek?t=TOKEN — a reminder recipient opts out.
//
// PUBLIC (manifest verejna_api): the recipient is the client of one of our
// customers and has no account. The link in every reminder leads to our
// page web/odhlaseni.html, whose button calls this — a mail scanner that
// opens the link does not run the button, so it does not opt anyone out.
//
// The token is RANDOM: 32 bytes made for each reminder sent
// (pripominky.js), stored only as its SHA-256 digest in odhlasovaci_odkazy
// with the digest of the address it opts out, valid for a year. Knowing
// someone's e-mail address no longer gives you their opt-out link (owner's
// security review: the token used to be the address's digest), and the
// address itself never travels in the link. An unknown or expired token is
// a 404 and records nothing.
//
// Why a GET that records: the template allows a product's public endpoint
// to read only (no POST without an account). What it records only STOPS
// reminders to one address, and it is idempotent. Bounded like the
// template's public writes: per network address and hour, and new rows per
// product and day, both counted in D1 (ochrana.js vLimitu). Expired links
// and opt-outs older than 5 years go.
//
// → {stav: "odhlaseno"}

import { json, otisk, ted } from "../../spolecne.js";
import { adresaKlienta, vLimitu } from "../../ochrana.js";
import { chyba } from "../../gatelog.js";

const TOKEN = /^[0-9a-f]{64}$/;
const LIMIT_IP_HODINA = 30;
const NOVYCH_ZA_DEN = 2000;
const UCHOVAT_S = 5 * 365 * 86400;
const BEZ_CACHE = { "Cache-Control": "no-store" };

function neplatny() {
  return json({ chyba: "Odkaz pro odhlášení není platný.", kod: "odkaz_neplatny" }, 404, BEZ_CACHE);
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const t = String(new URL(request.url).searchParams.get("t") || "").trim().toLowerCase();
  if (!TOKEN.test(t)) return neplatny();
  // Before any lookup: guessing tokens costs the guesser's hourly budget.
  if (!(await vLimitu(env, "odhlaseni_ip", adresaKlienta(request, env), LIMIT_IP_HODINA, 3600))) {
    return chyba("moc_pokusu", "Příliš mnoho pokusů. Zkuste to prosím za hodinu.", 429);
  }
  const nyni = ted();
  // mimo-uzivatele: veřejný odkaz z připomínky se hledá podle otisku náhodného tokenu, ne podle přihlášení
  const odkaz = await env.DB.prepare("SELECT otisk_adresy FROM odhlasovaci_odkazy WHERE otisk_tokenu = ? AND vyprsi > ?")
    .bind(await otisk(t), nyni).first();
  if (!odkaz) return neplatny();

  // mimo-uzivatele: odhlášení příjemce platí pro všechny účty, řádek nepatří žádnému účtu
  const uz = await env.DB.prepare("SELECT 1 AS x FROM odhlasene_adresy WHERE otisk = ?").bind(odkaz.otisk_adresy).first();
  if (!uz) {
    if (!(await vLimitu(env, "odhlaseni_den", "vse", NOVYCH_ZA_DEN, 86400))) {
      return chyba("moc_pokusu", "Příliš mnoho pokusů. Zkuste to prosím zítra.", 429);
    }
    // mimo-uzivatele: odhlášení příjemce platí pro všechny účty, řádek nepatří žádnému účtu
    await env.DB.prepare("INSERT OR IGNORE INTO odhlasene_adresy (otisk, vytvoreno) VALUES (?, ?)")
      .bind(odkaz.otisk_adresy, nyni).run();
  }
  // mimo-uzivatele: úklid prošlých odkazů všech účtů (bez plánovače)
  await env.DB.prepare("DELETE FROM odhlasovaci_odkazy WHERE vyprsi < ?").bind(nyni).run();
  // mimo-uzivatele: úklid otisků starších 5 let, týká se všech řádků tabulky
  await env.DB.prepare("DELETE FROM odhlasene_adresy WHERE vytvoreno < ?").bind(nyni - UCHOVAT_S).run();
  return json({ stav: "odhlaseno" }, 200, BEZ_CACHE);
}
