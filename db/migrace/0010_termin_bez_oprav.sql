-- Gatelog: termín příští prohlídky už neposouvá oprava (build 45).
--
-- Přepočte vrata.pristi_servis u vrat, která mají aspoň jednu nesmazanou
-- opravu (i u smazaných vrat, ať po obnovení mají správný termín). Ostatní
-- vrata se nemění. Výpočet je stejný jako gatelog.js prepocitejTermin:
-- základ je novější z dat poslední prohlídky nebo montáže a posledního
-- servisu před evidencí, k němu interval vrat; bez základu NULL (bez termínu).
--
-- Konec měsíce jako pridejMesice: 31. 8. + 6 měsíců = 28. nebo 29. 2. Proto
-- první den cílového měsíce a menší z čísel (den základu, poslední den
-- měsíce); samotné '+N months' by přeteklo do března. 43200 = poledne UTC.

UPDATE vrata SET pristi_servis = (
  SELECT CASE WHEN z.zaklad = 0 THEN NULL ELSE
    CAST(strftime('%s', z.zaklad, 'unixepoch', 'start of month', '+' || vrata.interval_mesicu || ' months') AS INTEGER)
    + (MIN(CAST(strftime('%d', z.zaklad, 'unixepoch') AS INTEGER),
           CAST(strftime('%d', z.zaklad, 'unixepoch', 'start of month',
                         '+' || (vrata.interval_mesicu + 1) || ' months', '-1 day') AS INTEGER)) - 1) * 86400
    + 43200 END
  FROM (SELECT MAX(
    IFNULL((SELECT MAX(s.datum) FROM servisy s WHERE s.vrata_id = vrata.id AND s.uzivatel_id = vrata.uzivatel_id
            AND s.smazano IS NULL AND s.druh IN ('prohlidka', 'montaz')), 0),
    IFNULL(vrata.posledni_servis_pred, 0)) AS zaklad) z
)
WHERE EXISTS (SELECT 1 FROM servisy o WHERE o.vrata_id = vrata.id AND o.uzivatel_id = vrata.uzivatel_id
  AND o.druh = 'oprava' AND o.smazano IS NULL);
