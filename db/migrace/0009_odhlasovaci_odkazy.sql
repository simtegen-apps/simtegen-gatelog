-- Gatelog: odkazy pro odhlášení z připomínek (build 1, bezpečnostní oprava).
--
-- Token v odkazu „Odhlásit připomínky“ byl otisk e-mailu — deterministický,
-- takže kdo znal adresu, spočítal si odkaz a odhlásil cizího příjemce. Teď je
-- token náhodný (32 bajtů), vzniká při odeslání připomínky a tady je jen jeho
-- SHA-256 otisk (únik tabulky nedá platné odkazy) s otiskem adresy příjemce,
-- kterou odhlásí. Řádek patří účtu, který připomínku poslal (smazání účtu ho
-- smaže); po roce vyprší (vyprsi) a smaže se.

CREATE TABLE odhlasovaci_odkazy (
    otisk_tokenu  TEXT PRIMARY KEY,
    uzivatel_id   INTEGER NOT NULL REFERENCES uzivatele(id) ON DELETE CASCADE,
    otisk_adresy  TEXT NOT NULL,
    vytvoreno     INTEGER NOT NULL DEFAULT (unixepoch()),
    vyprsi        INTEGER NOT NULL
);
CREATE INDEX idx_odhlasovaci_vyprsi ON odhlasovaci_odkazy(vyprsi);
CREATE INDEX idx_odhlasovaci_uzivatel ON odhlasovaci_odkazy(uzivatel_id, vyprsi);
