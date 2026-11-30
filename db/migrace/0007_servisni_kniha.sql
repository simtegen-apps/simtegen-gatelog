-- Gatelog: servisní kniha vrat a bran (build 1).
--
-- firma               údaje servisní firmy zákazníka (na štítku a v připomínce)
-- klienti             klienti servisáka (SVJ, firmy, domácnosti) — data zákazníkových
--                     klientů, v manifestu role „zpracovatel“
-- vrata               vrata a brány klientů; pristi_servis je spočítaný termín
--                     příští prohlídky, stitek_kod náhodný kód QR štítku
-- servisy             záznamy servisu (protokol s kontrolními body)
-- pripominky_servisu  která vrata byla připomenuta pro který termín (ať jedna
--                     připomínka odejde jen jednou)
--
-- Data (datum servisu, termín) jsou unixové sekundy v poledne UTC daného dne.
-- smazano = čas smazání: smazané se dá vrátit; po 30 dnech se trvale odstraní
-- (gatelog.js uklid). Mezi tabulkami produktu záměrně bez REFERENCES: ukázková
-- data se odstraňují po rozsazích řádků (ukazka-uctu.js) a vazba by odstranění
-- zablokovala, kdyby k ukázkovým vratům zákazník zapsal vlastní servis.

CREATE TABLE firma (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    uzivatel_id     INTEGER NOT NULL UNIQUE REFERENCES uzivatele(id) ON DELETE CASCADE,
    nazev           TEXT,
    telefon         TEXT,
    email_odpovedi  TEXT,
    zmeneno         INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE klienti (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    uzivatel_id         INTEGER NOT NULL REFERENCES uzivatele(id) ON DELETE CASCADE,
    nazev               TEXT NOT NULL,
    email               TEXT,
    telefon             TEXT,
    posilat_pripominky  INTEGER NOT NULL DEFAULT 1,
    jazyk               TEXT NOT NULL DEFAULT 'cs',
    poznamka            TEXT,
    vytvoreno           INTEGER NOT NULL DEFAULT (unixepoch()),
    smazano             INTEGER
);
CREATE INDEX idx_klienti_uzivatel ON klienti(uzivatel_id, smazano);

CREATE TABLE vrata (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    uzivatel_id           INTEGER NOT NULL REFERENCES uzivatele(id) ON DELETE CASCADE,
    klient_id             INTEGER NOT NULL,
    oznaceni              TEXT NOT NULL,
    druh                  TEXT NOT NULL DEFAULT 'sekcni',
    adresa                TEXT,
    vyrobce_pohonu        TEXT,
    model_pohonu          TEXT,
    vyrobni_cislo         TEXT,
    rok_montaze           INTEGER,
    interval_mesicu       INTEGER NOT NULL DEFAULT 12,
    posledni_servis_pred  INTEGER,
    pristi_servis         INTEGER,
    stitek_kod            TEXT NOT NULL UNIQUE,
    vytvoreno             INTEGER NOT NULL DEFAULT (unixepoch()),
    smazano               INTEGER
);
CREATE INDEX idx_vrata_termin ON vrata(uzivatel_id, pristi_servis);
CREATE INDEX idx_vrata_klient ON vrata(uzivatel_id, klient_id);

CREATE TABLE servisy (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    uzivatel_id  INTEGER NOT NULL REFERENCES uzivatele(id) ON DELETE CASCADE,
    vrata_id     INTEGER NOT NULL,
    datum        INTEGER NOT NULL,
    druh         TEXT NOT NULL DEFAULT 'prohlidka',
    technik      TEXT,
    body         TEXT NOT NULL DEFAULT '{}',
    zavady       TEXT,
    vysledek     TEXT NOT NULL DEFAULT 'vyhovuje',
    vytvoreno    INTEGER NOT NULL DEFAULT (unixepoch()),
    smazano      INTEGER
);
CREATE INDEX idx_servisy_vrata ON servisy(uzivatel_id, vrata_id, datum);

CREATE TABLE pripominky_servisu (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    uzivatel_id  INTEGER NOT NULL REFERENCES uzivatele(id) ON DELETE CASCADE,
    vrata_id     INTEGER NOT NULL,
    klient_id    INTEGER NOT NULL,
    termin       INTEGER NOT NULL,
    odeslano     INTEGER NOT NULL DEFAULT (unixepoch()),
    kanal        TEXT NOT NULL DEFAULT 'email'
);
CREATE INDEX idx_pripominky_vrata ON pripominky_servisu(uzivatel_id, vrata_id, termin);
CREATE INDEX idx_pripominky_cas ON pripominky_servisu(uzivatel_id, odeslano);
