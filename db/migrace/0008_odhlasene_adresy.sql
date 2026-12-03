-- Gatelog: příjemci, kteří si připomínky servisu odhlásili (build 1, bezpečnostní oprava).
--
-- Jen otisk (SHA-256) e-mailové adresy, nikdy adresa sama. Odhlášení platí
-- pro VŠECHNY účty produktu: na odhlášenou adresu nepošle připomínku žádná
-- servisní firma. Proto řádek nepatří žádnému účtu: uzivatel_id je vždy
-- NULL (sloupec drží jednotný tvar tabulek; export a smazání účtu se ho
-- netýkají). Po 5 letech se otisk smaže (functions/api/odhlaseni-pripominek.js).

CREATE TABLE odhlasene_adresy (
    otisk        TEXT PRIMARY KEY,
    uzivatel_id  INTEGER,
    vytvoreno    INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX idx_odhlasene_cas ON odhlasene_adresy(vytvoreno);
