// The product's root middleware (moved here from functions/_middleware.js,
// which is now the template's: it installs the database guard, then runs
// this file's onRequest for every request). Export onRequest only.

// Session middleware: resolve the cookie once, hand the user to every
// handler via context.data.uzivatel. Handlers stay one-purpose files.
//
// The subscription state rides along (context.data.predplatne): one extra
// query per API call, so a product route can gate with vyzadujPredplatne()
// and /api/ja can show it, without either re-deriving the rules.

import { stavPredplatneho } from "./predplatne.js";

export async function onRequest(context) {
  const uzivatel = context.data.uzivatel;
  context.data.uzivatel = uzivatel;
  context.data.predplatne = uzivatel
    ? await stavPredplatneho(context.env, uzivatel)
    : null;
  return context.next();
}
