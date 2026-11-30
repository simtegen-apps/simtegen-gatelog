// POST /api/pripominky {vrata_ids?} — send the service reminders.
//
// The servisák's own tap, never a schedule: every gate due by the end of
// next month whose client has an e-mail, wants reminders and has not been
// reminded for this term yet. One e-mail per client (all their due gates in
// it), in the client's language, from our sender with Reply-To set to the
// firm — the client answers the firm, not us. Each (gate, term) is written
// to pripominky_servisu, so a second tap sends nothing.
//
// vrata_ids narrows it to those gates. Development mode (VYVOJ), the demo
// account and the invented example.cz/.com addresses of the sample data are
// recorded as sent without any e-mail leaving.
//
// → {odeslano: e-mails, vrat: gates, preskoceno: gates without e-mail or
//    with reminders off, zbyva_dnes: e-mails left today, vyvoj?: true}

import { json, ted } from "../../spolecne.js";
import { vyzadujPredplatne } from "../../predplatne.js";
import { vyvoj } from "../../ochrana.js";
import { htmlEmailu, PRILOHA_LOGA } from "../../email_obal.js";
import { chyba, cisloId, ctiTelo, hraniceTerminu, lzePoslat, SQL_TERMINY } from "../../gatelog.js";

const MAX_EMAILU_DEN = 100;
const BARVA = "#a84300";
const BEZ_ODESLANI = /@(?:[\w-]+\.)*example\.(?:cz|com)$|\.invalid$/i;
const MESICE_EN = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

function datum(t, jazyk) {
  const d = new Date(t * 1000);
  return jazyk === "en"
    ? `${d.getUTCDate()} ${MESICE_EN[d.getUTCMonth()]} ${d.getUTCFullYear()}`
    : `${d.getUTCDate()}. ${d.getUTCMonth() + 1}. ${d.getUTCFullYear()}`;
}

function zprava(firma, klient, vrata, dnes) {
  const en = klient.jazyk === "en";
  const kontakt = firma.telefon || firma.email_odpovedi || "";
  const radky = vrata.map((v) => {
    const kde = v.adresa ? `${v.oznaceni}, ${v.adresa}` : v.oznaceni;
    const kdy = datum(v.pristi_servis, klient.jazyk);
    if (v.pristi_servis < dnes) return en ? `- ${kde}: overdue (${kdy})` : `- ${kde}: po termínu (${kdy})`;
    return `- ${kde}: ${kdy}`;
  });
  const subject = en ? `${firma.nazev}: your gate service is due` : `${firma.nazev}: termín servisu vrat`;
  const text = en
    ? "Hello,\n\nthe regular service inspection of your gates is due:\n" + radky.join("\n") + "\n\n"
      + "A regular inspection keeps your gates safe and reliable. "
      + (kontakt ? `Reply to this e-mail or call ${kontakt} to book a visit.` : "Reply to this e-mail to book a visit.")
      + `\n\nKind regards\n${firma.nazev}` + (firma.telefon ? `\n${firma.telefon}` : "")
      + "\n\nDon't want these reminders? Just tell us in a reply.\n"
    : "Dobrý den,\n\nblíží se termín pravidelné servisní prohlídky vašich vrat:\n" + radky.join("\n") + "\n\n"
      + "Pravidelná prohlídka udrží vrata bezpečná a spolehlivá. "
      + (kontakt ? `Termín si domluvte odpovědí na tento e-mail nebo na telefonu ${kontakt}.`
        : "Termín si domluvte odpovědí na tento e-mail.")
      + `\n\nS pozdravem\n${firma.nazev}` + (firma.telefon ? `\n${firma.telefon}` : "")
      + "\n\nPřipomínky už dostávat nechcete? Napište nám to v odpovědi.\n";
  const html = htmlEmailu({ predmet: subject, text, produkt: firma.nazev, barva: BARVA, jazyk: en ? "en" : "cs" });
  return { subject, text, html };
}

export async function onRequestPost(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const telo = (await ctiTelo(request)) || {};
  const ucet = data.uzivatel.id;

  const firma = await env.DB.prepare(
    "SELECT nazev, telefon, email_odpovedi FROM firma WHERE uzivatel_id = ?"
  ).bind(ucet).first();
  if (!firma || !firma.nazev || !(firma.telefon || firma.email_odpovedi)) {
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

  const nyni = ted();
  const dnes = Math.floor(nyni / 86400) * 86400;
  const dnesOdeslano = await env.DB.prepare(
    "SELECT COUNT(DISTINCT klient_id || ':' || odeslano) AS n FROM pripominky_servisu " +
    "WHERE uzivatel_id = ? AND odeslano > ?"
  ).bind(ucet, nyni - 86400).first();
  let volno = Math.max(0, MAX_EMAILU_DEN - Number((dnesOdeslano && dnesOdeslano.n) || 0));
  if (podleKlienta.size && !volno) {
    return chyba("limit_dne", "Dnes už odešlo 100 připomínek. Další pošlete zítra.", 429);
  }

  let odeslano = 0, vrat = 0, selhalo = 0;
  for (const k of podleKlienta.values()) {
    if (!volno) break;
    const bezOdeslani = vyvojovy || BEZ_ODESLANI.test(k.email);
    if (!bezOdeslani) {
      const z = zprava(firma, k, k.vrata, dnes);
      const odpovedi = firma.email_odpovedi || data.uzivatel.email;
      let ok = false;
      try {
        const odpoved = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: env.EMAIL_ODESILATEL, to: [k.email], reply_to: odpovedi,
            subject: z.subject, text: z.text, html: z.html, attachments: [PRILOHA_LOGA],
            headers: { "List-Unsubscribe": `<mailto:${odpovedi}>` },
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
  if (selhalo && !odeslano) {
    return chyba("pripominky_neodeslany", "Připomínky se nepodařilo odeslat. Zkuste to prosím znovu.", 503);
  }
  return json({ odeslano, vrat, selhalo, preskoceno, zbyva_dnes: volno, ...(vyvojovy ? { vyvoj: true } : {}) });
}
