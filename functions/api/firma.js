import "../../zamek.js";
// /api/firma — the service firm's own details: name, phone and the e-mail
// clients' replies go to. They are shown on the gate's QR label and sign
// the reminder e-mail.
//
// GET → {firma: {nazev, telefon, email_odpovedi} | null}
// PUT {nazev, telefon, email_odpovedi} → {firma}

import { json, ted } from "../../spolecne.js";
import { vyzadujPredplatne } from "../../predplatne.js";
import { chyba, ctiTelo, platnyEmail, platnyTelefon, text } from "../../gatelog.js";

export async function onRequestGet(context) {
  const { env, data } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const firma = await env.DB.prepare(
    "SELECT nazev, telefon, email_odpovedi FROM firma WHERE uzivatel_id = ?"
  ).bind(data.uzivatel.id).first();
  return json({ firma: firma || null });
}

export async function onRequestPut(context) {
  const { env, data, request } = context;
  if (!data.uzivatel) return json({ chyba: "Nejste přihlášeni.", kod: "neprihlasen" }, 401);
  const stop = vyzadujPredplatne(context);
  if (stop) return stop;
  const telo = await ctiTelo(request);
  if (!telo) return chyba("format", "Neplatný požadavek.", 400);
  const nazev = text(telo.nazev, 120);
  if (!nazev) return chyba("firma_nazev", "Vyplňte název firmy.");
  const telefon = text(telo.telefon, 40);
  if (telefon && !platnyTelefon(telefon)) return chyba("telefon_neplatny", "Zadejte platné telefonní číslo.");
  const email = text(telo.email_odpovedi, 254);
  if (email && !platnyEmail(email)) return chyba("email_neplatny", "Zadejte platnou e-mailovou adresu.");
  await env.DB.prepare(
    "INSERT INTO firma (uzivatel_id, nazev, telefon, email_odpovedi, zmeneno) VALUES (?, ?, ?, ?, ?) " +
    "ON CONFLICT(uzivatel_id) DO UPDATE SET nazev = excluded.nazev, telefon = excluded.telefon, " +
    "email_odpovedi = excluded.email_odpovedi, zmeneno = excluded.zmeneno"
  ).bind(data.uzivatel.id, nazev, telefon, email ? email.toLowerCase() : null, ted()).run();
  return json({ firma: { nazev, telefon, email_odpovedi: email ? email.toLowerCase() : null } });
}
