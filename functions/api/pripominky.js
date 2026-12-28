import "../../zamek.js";
// POST /api/pripominky {vrata_ids?} — send the service reminders.
//
// The servisák's own tap, never a schedule: every gate due by the end of
// next month whose client has an e-mail, wants reminders and has not been
// reminded for this term yet. One e-mail per client (all their due gates in
// it), in the client's language. Each (gate, term) is written to
// pripominky_servisu, so a second tap sends nothing.
//
// These e-mails go to people who are NOT our customers, from SimteGen's
// sender — so the abuse limits are part of the feature (security review,
// build 1): anyone can open a trial account and type in any addresses.
//   - per account: 20 calls an hour, and 10 e-mails a day in the trial, 100
//     when paid — "paid" meaning a period actually paid (predplatne.plati_do),
//     never the template's grace period after an unpaid order. The daily budget is taken ATOMICALLY in D1 (vLimitu: one
//     INSERT … ON CONFLICT … RETURNING) right before each e-mail, so parallel
//     requests cannot each see the full budget; an attempt that fails at
//     Resend still costs it, so retries cannot loop for free;
//   - per product and day, two SEPARATE pools: 200 for all trial accounts
//     together, 1000 for paid accounts — a trial account can never use up
//     what paying customers need. A pool is counted only after the
//     account's own budget said yes, so an account that is out of budget
//     cannot drain a pool by calling again and again (security review);
//   - the firm's name, the gate's label and address are stripped of links,
//     e-mail addresses, domains and line breaks before they enter the mail;
//   - Reply-To is the account's own e-mail, the one it signs in with (proven
//     by the login link) — never an address typed into a form;
//   - every mail carries an opt-out link to OUR page (List-Unsubscribe too);
//     an address that opted out (odhlasene_adresy, a digest) gets nothing
//     from any account, and the client is switched to "no reminders";
//   - the opt-out token is RANDOM (32 bytes, novyToken), made for each mail
//     sent and stored only as its SHA-256 digest (odhlasovaci_odkazy, 1 year)
//     — knowing someone's address does not give you their opt-out link
//     (owner's security review: the token used to be the address's digest).
//
// vrata_ids narrows it to those gates. Development mode (VYVOJ), the demo
// account and the invented example.cz/.com addresses of the sample data are
// recorded as sent without any e-mail leaving. The firm's name and phone are
// required only when a client with a real address is among the recipients.
//
// → {odeslano: e-mails, vrat: gates, selhalo, preskoceno, odhlaseno,
//    omezeno?: "limit_zkusebni"|"limit_dne"|"limit_produktu" (stopped part-way), vyvoj?}
//   Development mode only (VYVOJ, never production — like the login link in
//   prihlaseni.js): odhlasovaci_tokeny, so the acceptance tests can follow
//   the opt-out link that would have gone by e-mail.

import { json, novyToken, otisk, ted } from "../../spolecne.js";
import { stavPredplatneho, vyzadujPredplatne } from "../../predplatne.js";
import { vLimitu, vyvoj } from "../../ochrana.js";
import { htmlEmailu, PRILOHA_LOGA } from "../../email_obal.js";
import {
  bezOdkazu, chyba, cisloId, ctiTelo, hraniceTerminu, lzePoslat, otiskAdresy, platnyTelefon, SQL_TERMINY,
  vymyslenaAdresa,
} from "../../gatelog.js";

const MAX_EMAILU_DEN = 100;
const MAX_EMAILU_DEN_ZKUSEBNI = 10;
const MAX_PLACENE_DEN = 1000;
const MAX_ZKUSEBNI_DEN = 200;
const MAX_VOLANI_HODINA = 20;
const DEN_S = 86400;
const LIMITY = {
  limit_zkusebni: "Ve zkušebním období odejde nejvýš 10 připomínek denně. Další pošlete zítra.",
  limit_dne: "Dnes už odešlo 100 připomínek. Další pošlete zítra.",
  limit_produktu: "Odesílání připomínek je dnes vytížené. Zkuste to prosím zítra.",
};
// An opt-out link works for a year after the reminder it came in.
const PLATNOST_ODKAZU_S = 365 * DEN_S;
const BARVA = "#2b5bd7";
const MESICE_EN = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

function datum(t, jazyk) {
  const d = new Date(t * 1000);
  return jazyk === "en"
    ? `${d.getUTCDate()} ${MESICE_EN[d.getUTCMonth()]} ${d.getUTCFullYear()}`
    : `${d.getUTCDate()}. ${d.getUTCMonth() + 1}. ${d.getUTCFullYear()}`;
}

function zprava(firma, klient, vrata, dnes, odhlasit) {
  const en = klient.jazyk === "en";
  const radky = vrata.map((v) => {
    const oznaceni = bezOdkazu(v.oznaceni, 80) || "—";
    const adresa = bezOdkazu(v.adresa, 200);
    const kde = adresa ? `${oznaceni}, ${adresa}` : oznaceni;
    const kdy = datum(v.pristi_servis, klient.jazyk);
    if (v.pristi_servis < dnes) return en ? `- ${kde}: overdue (${kdy})` : `- ${kde}: po termínu (${kdy})`;
    return `- ${kde}: ${kdy}`;
  });
  const subject = en ? `${firma.nazev}: your gate service is due` : `${firma.nazev}: termín servisu vrat`;
  const text = en
    ? "Hello,\n\nthe regular service inspection of your gates is due:\n" + radky.join("\n") + "\n\n"
      + "A regular inspection keeps your gates safe and reliable. "
      + `Reply to this e-mail or call ${firma.telefon} to book a visit.`
      + `\n\nKind regards\n${firma.nazev}\n${firma.telefon}`
      + `\n\n${firma.nazev} sends this reminder through the Gatelog app. Don't want these reminders? Unsubscribe here:\n`
      + `${odhlasit}\n`
    : "Dobrý den,\n\nblíží se termín pravidelné servisní prohlídky vašich vrat:\n" + radky.join("\n") + "\n\n"
      + "Pravidelná prohlídka udrží vrata bezpečná a spolehlivá. "
      + `Termín si domluvte odpovědí na tento e-mail nebo na telefonu ${firma.telefon}.`
      + `\n\nS pozdravem\n${firma.nazev}\n${firma.telefon}`
      + `\n\nTuto připomínku vám posílá ${firma.nazev} přes aplikaci Gatelog. Připomínky už nechcete? Odhlaste je zde:\n`
      + `${odhlasit}\n`;
  const html = htmlEmailu({ predmet: subject, text, produkt: firma.nazev, barva: BARVA, jazyk: en ? "en" : "cs",
    odkazy: [odhlasit] });
  return { subject, text, html };
}

export async function onRequestPost(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const ucet = data.uzivatel.id;
  // Calls per account and hour (D1): no tight loop of requests, whatever
  // each of them would send.
  if (!(await vLimitu(env, "pripominky_volani", String(ucet), MAX_VOLANI_HODINA, 3600))) {
    return chyba("moc_pokusu", "Příliš mnoho pokusů. Zkuste to prosím za hodinu.", 429);
  }
  const telo = (await ctiTelo(request)) || {};
  // Paid = a period actually paid (plati_do in predplatne, written only by
  // the payment workflow / Google Play), read again here. NOT the request's
  // data.predplatne: the template's grace period (ochrannaLhuta in
  // functions/api/_middleware.js) shows "aktivni" for 17 days after any
  // open order — unpaid, with made-up billing details — and such an account
  // would get the paid budget and the paid customers' pool (security review).
  // Access to the app stays the template's call; only the reminder limits
  // ask for real money.
  const zaplaceno = await stavPredplatneho(env, data.uzivatel);
  const zkusebni = zaplaceno.stav !== "aktivni" || Boolean(data.predplatne && data.predplatne.ochranna_lhuta);

  const ulozena = await env.DB.prepare(
    "SELECT nazev, telefon FROM firma WHERE uzivatel_id = ?"
  ).bind(ucet).first();
  // Name and phone sign the reminder; both cleaned for a mail to strangers.
  const firma = {
    nazev: bezOdkazu(ulozena && ulozena.nazev, 120),
    telefon: ulozena && platnyTelefon(ulozena.telefon) ? String(ulozena.telefon).trim() : "",
  };
  const vyvojovy = vyvoj(env) || String(data.uzivatel.email || "").endsWith(".invalid");
  if (!vyvojovy && (!env.RESEND_API_KEY || !env.EMAIL_ODESILATEL)) {
    return chyba("pripominky_nejdou", "Odesílání připomínek teď nefunguje. Zkuste to prosím později.", 503);
  }

  let vybrana = null;
  if (Array.isArray(telo.vrata_ids)) {
    vybrana = new Set(telo.vrata_ids.map(cisloId).filter(Boolean));
  }
  const radky = (await env.DB.prepare(SQL_TERMINY).bind(ucet, hraniceTerminu()).all()).results
    .filter((r) => !vybrana || vybrana.has(r.vrata_id));
  const podleKlienta = new Map();
  let preskoceno = 0;
  for (const r of radky) {
    if (r.pripomenuto) continue;
    if (!lzePoslat(r)) {
      preskoceno += 1;
      continue;
    }
    const k = podleKlienta.get(r.klient_id) || { id: r.klient_id, email: r.email, jazyk: r.jazyk, vrata: [] };
    k.vrata.push(r);
    podleKlienta.set(r.klient_id, k);
  }
  if (!(firma.nazev && firma.telefon) && [...podleKlienta.values()].some((k) => !vymyslenaAdresa(k.email))) {
    return chyba("firma_chybi", "Nejdřív vyplňte v Účtu název firmy a telefon — podepíší připomínku.", 409);
  }

  // Recipients who opted out — from any firm's reminder — get nothing, and
  // the client is switched to "no reminders" in this account.
  let odhlaseno = 0;
  for (const k of [...podleKlienta.values()]) {
    k.otisk = await otiskAdresy(k.email);
    // mimo-uzivatele: odhlášení příjemce platí pro všechny účty, řádek nepatří žádnému účtu
    const odhlasen = await env.DB.prepare("SELECT 1 AS x FROM odhlasene_adresy WHERE otisk = ?").bind(k.otisk).first();
    if (!odhlasen) continue;
    await env.DB.prepare(
      "UPDATE klienti SET posilat_pripominky = 0 WHERE id = ? AND uzivatel_id = ?"
    ).bind(k.id, ucet).run();
    podleKlienta.delete(k.id);
    odhlaseno += k.vrata.length;
  }

  const nyni = ted();
  const dnes = Math.floor(nyni / DEN_S) * DEN_S;
  const maxDen = zkusebni ? MAX_EMAILU_DEN_ZKUSEBNI : MAX_EMAILU_DEN;
  const limitUctu = zkusebni ? "limit_zkusebni" : "limit_dne";

  // One e-mail's budget, taken atomically in D1 before it goes. The
  // account's own budget first: only when it says yes is the pool of its
  // kind counted — trial accounts and paid accounts never share a pool.
  async function rezervuj() {
    if (!(await vLimitu(env, "pripominky_ucet", String(ucet), maxDen, DEN_S))) return limitUctu;
    const pool = zkusebni
      ? await vLimitu(env, "pripominky_zkusebni", "vse", MAX_ZKUSEBNI_DEN, DEN_S)
      : await vLimitu(env, "pripominky_placene", "vse", MAX_PLACENE_DEN, DEN_S);
    return pool ? null : "limit_produktu";
  }

  // Expired opt-out links of this account go (housekeeping without a scheduler).
  await env.DB.prepare(
    "DELETE FROM odhlasovaci_odkazy WHERE uzivatel_id = ? AND vyprsi < ?"
  ).bind(ucet, nyni).run();

  // A fresh random opt-out token for one mail; only its digest is kept.
  async function odkazOdhlaseni(k) {
    const token = novyToken();
    await env.DB.prepare(
      "INSERT INTO odhlasovaci_odkazy (otisk_tokenu, uzivatel_id, otisk_adresy, vytvoreno, vyprsi) " +
      "VALUES (?, ?, ?, ?, ?)"
    ).bind(await otisk(token), ucet, k.otisk, nyni, nyni + PLATNOST_ODKAZU_S).run();
    return token;
  }

  const zaklad = new URL(request.url).origin;
  const vyvojoveTokeny = [];
  let odeslano = 0, vrat = 0, selhalo = 0, omezeno = null;
  for (const k of podleKlienta.values()) {
    const bezOdeslani = vyvojovy || vymyslenaAdresa(k.email);
    if (bezOdeslani && vyvoj(env)) {
      // Development mode: the link the e-mail would carry, for the tests.
      vyvojoveTokeny.push(await odkazOdhlaseni(k));
    }
    if (!bezOdeslani) {
      omezeno = await rezervuj();
      if (omezeno) break;
      const odhlasit = `${zaklad}/odhlaseni?t=${await odkazOdhlaseni(k)}`;
      const z = zprava(firma, k, k.vrata, dnes, odhlasit);
      let ok = false;
      try {
        const odpoved = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: env.EMAIL_ODESILATEL, to: [k.email], reply_to: data.uzivatel.email,
            subject: z.subject, text: z.text, html: z.html, attachments: [PRILOHA_LOGA],
            headers: { "List-Unsubscribe": `<${odhlasit}>` },
          }),
        });
        ok = odpoved.ok;
      } catch {
        ok = false;
      }
      if (!ok) {
        selhalo += 1;
        continue;
      }
    }
    await env.DB.batch(k.vrata.map((v) => env.DB.prepare(
      "INSERT INTO pripominky_servisu (uzivatel_id, vrata_id, klient_id, termin, odeslano, kanal) " +
      "VALUES (?, ?, ?, ?, ?, 'email')"
    ).bind(ucet, v.vrata_id, k.id, v.pristi_servis, nyni)));
    odeslano += 1;
    vrat += k.vrata.length;
  }
  if (omezeno && !odeslano) return chyba(omezeno, LIMITY[omezeno], 429);
  if (selhalo && !odeslano) {
    return chyba("pripominky_neodeslany", "Připomínky se nepodařilo odeslat. Zkuste to prosím znovu.", 503);
  }
  return json({ odeslano, vrat, selhalo, preskoceno, odhlaseno,
    ...(omezeno ? { omezeno } : {}),
    ...(vyvojovy ? { vyvoj: true } : {}),
    ...(vyvoj(env) ? { odhlasovaci_tokeny: vyvojoveTokeny } : {}) });
}
