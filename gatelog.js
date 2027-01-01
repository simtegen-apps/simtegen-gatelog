// Gatelog — shared helpers of the product's Functions (dates, codes, the
// inspection checklist, recomputing the next service, housekeeping). Lives
// OUTSIDE functions/ like spolecne.js: everything under functions/ is a
// route candidate.
//
// Dates of a service and of the next inspection are days, not moments: they
// are stored as unix seconds at 12:00 UTC of that day, so no time zone on
// earth turns "12. 11." into "11. 11.".

import { json, otisk, ted } from "./spolecne.js";

export const DEN = 86400;
// Deleted rows can be taken back for 30 days, then they go for good
// (the manifest says so: "nejpozději po 30 dnech").
export const LHUTA_SMAZANI = 30 * DEN;

export const DRUHY_VRAT = ["sekcni", "vyklopna", "rolovaci", "kridlova", "posuvna", "zavora", "prumyslova"];
export const DRUHY_SERVISU = ["prohlidka", "oprava", "montaz"];
export const VYSLEDKY = ["vyhovuje", "s_vyhradou", "nevyhovuje"];
export const STAVY_BODU = ["ok", "zavada", "nehodnoceno"];
// The checklist of a periodic inspection of a powered gate (EN 12453 /
// EN 13241 in spirit — an orientation, not a certified revision).
export const KONTROLNI_BODY = ["mechanika", "vedeni", "pohon", "sila", "fotobunky", "odblokovani",
  "vystraha", "ovladani"];
export const INTERVALY = [3, 6, 12, 24];

// Upper case without look-alikes (0/O, 1/I): read off a label by eye too.
const ABECEDA = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const KOD_STITKU = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,189}\.[^\s@]{2,}$/;
const TELEFON = /^[+0-9 ()/-]{3,40}$/;

// Gates with an inspection before the given moment (bind: account, moment),
// each with its client and when it was last reminded for THIS term — a new
// term after the next service is a new reminder.
export const SQL_TERMINY =
  "SELECT v.id AS vrata_id, v.oznaceni, v.adresa, v.pristi_servis, k.id AS klient_id, k.nazev AS klient, " +
  "k.telefon, k.email, k.posilat_pripominky, k.jazyk, " +
  "(SELECT MAX(p.odeslano) FROM pripominky_servisu p WHERE p.uzivatel_id = v.uzivatel_id " +
  "AND p.vrata_id = v.id AND p.termin = v.pristi_servis) AS pripomenuto " +
  "FROM vrata v JOIN klienti k ON k.id = v.klient_id AND k.uzivatel_id = v.uzivatel_id " +
  "WHERE v.uzivatel_id = ? AND v.smazano IS NULL AND k.smazano IS NULL " +
  "AND v.pristi_servis IS NOT NULL AND v.pristi_servis < ? ORDER BY v.pristi_servis, v.id LIMIT 1000";

// Reminders go for gates due by the end of NEXT month: a month's notice is
// what a client needs to book a visit.
export function hraniceTerminu() {
  return zacatekMesice(2);
}

export function lzePoslat(r) {
  return Boolean(r.email) && Number(r.posilat_pripominky) === 1 && !r.pripomenuto;
}

// The invented addresses of the sample data: a reminder to them is only
// recorded, no e-mail leaves — so there is nothing for the firm to sign.
export function vymyslenaAdresa(email) {
  return /@(?:[\w-]+\.)*example\.(?:cz|com)$|\.invalid$/i.test(String(email || ""));
}

// Free text that goes into an e-mail to someone who is not our customer (the
// reminder's subject, body and signature): one line, no links, no e-mail
// addresses, no bare domains — a firm name like "Vaše banka: ověřte účet na
// banka-overeni.cz" must not turn our sender into a phishing channel. Czech
// legal forms ("s.r.o.") and addresses ("Lipová 12, Brno") stay.
const ODKAZ_V_TEXTU = new RegExp(
  "(?:https?://|www\\.)\\S*" +
  "|\\S+@\\S+" +
  "|(?<![\\p{L}\\p{N}.-])[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*\\.\\p{L}{2,24}(?![\\p{L}\\p{N}])(?:/\\S*)?",
  "giu");

export function bezOdkazu(hodnota, max = 200) {
  return String(hodnota === undefined || hodnota === null ? "" : hodnota)
    .replace(/\p{Cc}+/gu, " ")
    .replace(ODKAZ_V_TEXTU, " ")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, max);
}

// A reminder recipient's address as a digest: the opt-out list keeps only
// this, never the address. It is NOT the token in the opt-out link — that
// one is random (pripominky.js, odhlasovaci_odkazy): a digest anyone can
// compute from an address would let them opt out someone else.
export function otiskAdresy(email) {
  return otisk("odhlaseni-pripominek|" + String(email || "").trim().toLowerCase());
}

export function chyba(kod, text, status = 422) {
  return json({ chyba: text, kod }, status);
}

export function nenalezeno() {
  return chyba("nenalezeno", "Záznam v evidenci není.", 404);
}

export async function ctiTelo(request) {
  try {
    const telo = await request.json();
    return telo && typeof telo === "object" && !Array.isArray(telo) ? telo : null;
  } catch {
    return null;
  }
}

export function cisloId(hodnota) {
  const n = Number(hodnota);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Free text from the body: trimmed, at most `max` characters, "" → null.
export function text(hodnota, max = 200) {
  if (hodnota === undefined || hodnota === null) return null;
  const s = String(hodnota).trim().slice(0, max);
  return s || null;
}

export function platnyEmail(hodnota) {
  return EMAIL.test(String(hodnota || ""));
}

export function platnyTelefon(hodnota) {
  return TELEFON.test(String(hodnota || ""));
}

export function poledne(rok, mesic0, den) {
  return Math.floor(Date.UTC(rok, mesic0, den, 12) / 1000);
}

export function dnes() {
  const d = new Date();
  return poledne(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

// The latest day a service may carry: the customer's "today" is up to a day
// ahead of UTC (Asia, or Czech midnight), so one day of grace, never more.
export function zitra() {
  return dnes() + DEN;
}

// A day from the body: "2026-11-12", a relative "-340d" (sample data and
// acceptance tests, which must stay true whatever day they run), or unix
// seconds. null = not given, undefined = given and wrong.
export function den(hodnota) {
  if (hodnota === undefined || hodnota === null || hodnota === "") return null;
  if (typeof hodnota === "number") {
    if (!Number.isFinite(hodnota)) return undefined;
    const d = new Date(hodnota * 1000);
    return rozumny(poledne(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  const s = String(hodnota).trim();
  let m = /^([+-]?\d{1,5})d$/.exec(s);
  if (m) return rozumny(dnes() + Number(m[1]) * DEN);
  m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return undefined;
  const rok = Number(m[1]), mesic = Number(m[2]) - 1, d = Number(m[3]);
  const t = poledne(rok, mesic, d);
  const kontrola = new Date(t * 1000);
  if (kontrola.getUTCMonth() !== mesic || kontrola.getUTCDate() !== d) return undefined;
  return rozumny(t);
}

function rozumny(t) {
  const rok = new Date(t * 1000).getUTCFullYear();
  return rok >= 1970 && rok <= 2100 ? t : undefined;
}

// 31. 1. + 1 month = 28./29. 2., never 3. 3.
export function pridejMesice(t, mesicu) {
  const d = new Date(t * 1000);
  const rok = d.getUTCFullYear(), mesic = d.getUTCMonth() + mesicu;
  const posledni = new Date(Date.UTC(rok, mesic + 1, 0)).getUTCDate();
  return poledne(rok, mesic, Math.min(d.getUTCDate(), posledni));
}

// The first second of a month, `posun` months from this one (0 = this).
export function zacatekMesice(posun) {
  const d = new Date();
  return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + posun, 1) / 1000);
}

export function novyKodStitku() {
  const bajty = new Uint8Array(10);
  crypto.getRandomValues(bajty);
  return [...bajty].map((b) => ABECEDA[b & 31]).join("");
}

// The next inspection: the latest inspection or installation (or the date of
// the last service before the gate came into the book) plus the gate's
// interval. A repair does not count: nobody checked the whole gate.
export async function prepocitejTermin(env, uzivatelId, vrataId) {
  const v = await env.DB.prepare(
    "SELECT interval_mesicu, posledni_servis_pred FROM vrata WHERE id = ? AND uzivatel_id = ?"
  ).bind(vrataId, uzivatelId).first();
  if (!v) return null;
  const s = await env.DB.prepare(
    "SELECT MAX(datum) AS posledni FROM servisy WHERE vrata_id = ? AND uzivatel_id = ? AND smazano IS NULL " +
    "AND druh IN ('prohlidka', 'montaz')"
  ).bind(vrataId, uzivatelId).first();
  const posledni = Math.max(Number(s && s.posledni) || 0, Number(v.posledni_servis_pred) || 0);
  const pristi = posledni ? pridejMesice(posledni, Number(v.interval_mesicu) || 12) : null;
  await env.DB.prepare(
    "UPDATE vrata SET pristi_servis = ? WHERE id = ? AND uzivatel_id = ?"
  ).bind(pristi, vrataId, uzivatelId).run();
  return pristi;
}

// Housekeeping without a scheduler: on a write of the same account, rows
// deleted more than 30 days ago go for good (with the services and
// reminders of a gate that went).
export async function uklid(env, uzivatelId) {
  const hranice = ted() - LHUTA_SMAZANI;
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM servisy WHERE uzivatel_id = ? AND (smazano < ? OR vrata_id IN " +
      "(SELECT id FROM vrata WHERE uzivatel_id = ? AND smazano < ?))"
    ).bind(uzivatelId, hranice, uzivatelId, hranice),
    env.DB.prepare(
      "DELETE FROM pripominky_servisu WHERE uzivatel_id = ? AND vrata_id IN " +
      "(SELECT id FROM vrata WHERE uzivatel_id = ? AND smazano < ?)"
    ).bind(uzivatelId, uzivatelId, hranice),
    env.DB.prepare("DELETE FROM vrata WHERE uzivatel_id = ? AND smazano < ?").bind(uzivatelId, hranice),
    env.DB.prepare("DELETE FROM klienti WHERE uzivatel_id = ? AND smazano < ?").bind(uzivatelId, hranice),
  ]);
}

// A client from the body (new client or edit). Returns {hodnoty} or {odpoved}.
export function klientZTela(telo) {
  const nazev = text(telo.nazev, 120);
  if (!nazev) return { odpoved: chyba("klient_nazev", "Vyplňte jméno nebo název klienta.") };
  const email = text(telo.email, 254);
  if (email && !platnyEmail(email)) return { odpoved: chyba("email_neplatny", "Zadejte platný e-mail klienta.") };
  const telefon = text(telo.telefon, 40);
  if (telefon && !platnyTelefon(telefon)) return { odpoved: chyba("telefon_neplatny", "Zadejte platné telefonní číslo.") };
  const jazyk = telo.jazyk === "en" ? "en" : "cs";
  const posilat = telo.posilat_pripominky === false || telo.posilat_pripominky === 0 ? 0 : 1;
  return { hodnoty: { nazev, email: email ? email.toLowerCase() : null, telefon, jazyk, posilat,
    poznamka: text(telo.poznamka, 500) } };
}

// A gate's own fields from the body. Returns {hodnoty} or {odpoved}.
export function vrataZTela(telo) {
  const oznaceni = text(telo.oznaceni, 80);
  if (!oznaceni) return { odpoved: chyba("vrata_oznaceni", "Vyplňte označení vrat, např. Garáž 1.") };
  const druh = DRUHY_VRAT.includes(telo.druh) ? telo.druh : "sekcni";
  const interval = INTERVALY.includes(Number(telo.interval_mesicu)) ? Number(telo.interval_mesicu) : 12;
  let rok = null;
  if (telo.rok_montaze !== undefined && telo.rok_montaze !== null && telo.rok_montaze !== "") {
    rok = Number(telo.rok_montaze);
    if (!Number.isInteger(rok) || rok < 1950 || rok > 2100) {
      return { odpoved: chyba("rok_neplatny", "Rok montáže zadejte jako čtyřmístný rok.") };
    }
  }
  const posledni = den(telo.posledni_servis);
  if (posledni === undefined) return { odpoved: chyba("datum_neplatne", "Datum zadejte ve tvaru den, měsíc a rok.") };
  if (posledni && posledni > zitra()) return { odpoved: chyba("datum_budouci", "Datum servisu nesmí být v budoucnu.") };
  return { hodnoty: { oznaceni, druh, interval, rok, posledni,
    adresa: text(telo.adresa, 200), vyrobce: text(telo.vyrobce_pohonu, 80),
    model: text(telo.model_pohonu, 80), vyrobniCislo: text(telo.vyrobni_cislo, 80) } };
}
