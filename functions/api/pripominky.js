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
//   - per account and day: 10 e-mails in the trial, 100 when paid;
//   - per product and day: 200 from all trial accounts together, 1000 in all
//     (vLimitu in D1, like the login limits — not a counter in memory);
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
// recorded as sent without any e-mail leaving.
//
// → {odeslano: e-mails, vrat: gates, preskoceno, odhlaseno, zbyva_dnes, vyvoj?}
//   Development mode only (VYVOJ, never production — like the login link in
//   prihlaseni.js): odhlasovaci_tokeny, so the acceptance tests can follow
//   the opt-out link that would have gone by e-mail.

import { json, novyToken, otisk, ted } from "../../spolecne.js";
import { vyzadujPredplatne } from "../../predplatne.js";
import { vLimitu, vyvoj } from "../../ochrana.js";
import { htmlEmailu, PRILOHA_LOGA } from "../../email_obal.js";
import {
  bezOdkazu, chyba, cisloId, ctiTelo, hraniceTerminu, lzePoslat, otiskAdresy, platnyTelefon, SQL_TERMINY,
} from "../../gatelog.js";

const MAX_EMAILU_DEN = 100;
const MAX_EMAILU_DEN_ZKUSEBNI = 10;
const MAX_PRODUKT_DEN = 1000;
const MAX_PRODUKT_DEN_ZKUSEBNI = 200;
const DEN_S = 86400;
// An opt-out link works for a year after the reminder it came in.
const PLATNOST_ODKAZU_S = 365 * DEN_S;
const BARVA = "#a84300";
const BEZ_ODESLANI = /@(?:[\w-]+\.)*example\.(?:cz|com)$|\.invalid$/i;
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
  const telo = (await ctiTelo(request)) || {};
  const ucet = data.uzivatel.id;
  const zkusebni = !data.predplatne || data.predplatne.stav !== "aktivni";

  const ulozena = await env.DB.prepare(
    "SELECT nazev, telefon FROM firma WHERE uzivatel_id = ?"
  ).bind(ucet).first();
  // Name and phone sign the reminder; both cleaned for a mail to strangers.
  const firma = {
    nazev: bezOdkazu(ulozena && ulozena.nazev, 120),
    telefon: ulozena && platnyTelefon(ulozena.telefon) ? String(ulozena.telefon).trim() : "",
  };
  if (!firma.nazev || !firma.telefon) {
    return chyba("firma_chybi", "Nejdřív vyplňte v Účtu název firmy a telefon — podepíší připomínku.", 409);
  }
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
  const dnesOdeslano = await env.DB.prepare(
    "SELECT COUNT(DISTINCT klient_id || ':' || odeslano) AS n FROM pripominky_servisu " +
    "WHERE uzivatel_id = ? AND odeslano > ?"
  ).bind(ucet, nyni - DEN_S).first();
  const maxDen = zkusebni ? MAX_EMAILU_DEN_ZKUSEBNI : MAX_EMAILU_DEN;
  let volno = Math.max(0, maxDen - Number((dnesOdeslano && dnesOdeslano.n) || 0));
  if (podleKlienta.size && !volno) {
    return zkusebni
      ? chyba("limit_zkusebni", "Ve zkušebním období odejde nejvýš 10 připomínek denně. Další pošlete zítra.", 429)
      : chyba("limit_dne", "Dnes už odešlo 100 připomínek. Další pošlete zítra.", 429);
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
  let odeslano = 0, vrat = 0, selhalo = 0, plnyProdukt = false;
  for (const k of podleKlienta.values()) {
    if (!volno) break;
    const bezOdeslani = vyvojovy || BEZ_ODESLANI.test(k.email);
    if (bezOdeslani && vyvoj(env)) {
      // Development mode: the link the e-mail would carry, for the tests.
      vyvojoveTokeny.push(await odkazOdhlaseni(k));
    }
    if (!bezOdeslani) {
      // The product's daily ceiling across all accounts (D1, per day).
      const vProduktu = await vLimitu(env, "pripominky_produkt", "vse", MAX_PRODUKT_DEN, DEN_S);
      const vZkusebnich = !zkusebni || await vLimitu(env, "pripominky_zkusebni", "vse", MAX_PRODUKT_DEN_ZKUSEBNI, DEN_S);
      if (!vProduktu || !vZkusebnich) {
        plnyProdukt = true;
        break;
      }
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
    volno -= 1;
  }
  if (plnyProdukt && !odeslano) {
    return chyba("limit_produktu", "Odesílání připomínek je dnes vytížené. Zkuste to prosím zítra.", 429);
  }
  if (selhalo && !odeslano) {
    return chyba("pripominky_neodeslany", "Připomínky se nepodařilo odeslat. Zkuste to prosím znovu.", 503);
  }
  return json({ odeslano, vrat, selhalo, preskoceno, odhlaseno, zbyva_dnes: volno,
    ...(vyvojovy ? { vyvoj: true } : {}),
    ...(vyvoj(env) ? { odhlasovaci_tokeny: vyvojoveTokeny } : {}) });
}
