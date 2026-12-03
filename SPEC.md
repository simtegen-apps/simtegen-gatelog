# Gatelog — specifikace v1.0, build 1

Schválená specifikace první verze (demo pro zákazníka nula). Tento soubor ji
shrnuje tak, jak je postavená, a na konci vypisuje odchylky, které vynutila
šablona — **ty potřebují výslovné potvrzení majitele** (jsou i v PR).

## Co vzniklo

Webová servisní kniha pro drobného servisáka vrat a bran. Eviduje klienty,
jejich vrata a servisy. Každý servis je krátký protokol s osmi kontrolními
body, ze kterého aplikace spočítá termín příští prohlídky. Na obrazovce
Termíny servisák vidí, komu vyprší servis, a jedním klepnutím pošle klientům
e-mailové připomínky. Každá vrata mají QR štítek: kdo ho naskenuje, vidí
poslední a příští prohlídku a telefon servisu — nikdy jméno ani kontakt klienta.

**Placená hodnota:** aplikace každý měsíc ukáže, kterým klientům vyprší
prohlídka, a jedním klepnutím jim pošle připomínku (každá může přinést zakázku
za 1–3 tis. Kč). Druhý nákup: evidence a historie rostou, termíny se opakují
každý rok a štítky na vratech ukazují servisní data jen s aktivním předplatným
(po vypršení jen kontakt firmy).

## Design

- Barva produktu `#a84300` (signální oranžová majáku vrat), tmavý režim `#f08a4b`;
  kontrast 5,5:1 na `#f6f4ef`, 7,3:1 na `#161513`. Jen ukazatel.
- Žádná obrazovka typu nástroj — servisák nic neskládá, výkres by byl ozdoba.
- Navigace: Termíny (výchozí) · Vrata · Účet. Nahlásit chybu v menu, na telefonu v hlavičce.

| Obrazovka | Typ | Hlavní akce | Tablet / notebook |
|---|---|---|---|
| Úvod (nepřihlášený) | přehled | Poslat přihlašovací odkaz | dva sloupce: text a štítek / přihlášení |
| Termíny | přehled (velké číslo = vrata po termínu + tento měsíc; na telefonu číslo a akce nahoře) | Odeslat připomínky (panel s počtem) | tabulka vlevo, číslo, akce a deník odeslaných vpravo |
| Vrata | přehled, seskupený podle klientů, hledání | Přidat vrata (nahoře, vedle Přidat klienta) | seznam vlevo, výzva k výběru vpravo |
| Detail vrat | přehled: příští servis, historie, QR štítek | Zapsat servis | seznam vlevo, detail vpravo (bez přechodu) |
| Zápis servisu | formulář s konceptem | Uložit servis | kontrolní body vlevo, závady a výsledek vpravo |
| Protokol | přehled k tisku | Vytisknout protokol | karta přes šířku |
| Účet | přehled: firma, předplatné, nastavení | (jen objednávka předplatného) | dva sloupce |
| Veřejný štítek `/stitek?k=KOD` | přehled bez menu | Zavolat servis | dva sloupce: vrata / kontakt |

Každá obrazovka má stav načítání (`.kostra`), prázdný (`.prazdno`, u Termínů
průvodce třemi kroky + „Naplnit ukázkovými daty“), chybový (`.hlaska.chyba`
s radou) a úspěšný (toast). Offline nechá poslední obrazovku (`SimteGen.offline`).

## Datový model (migrace `db/migrace/0007_servisni_kniha.sql`)

Časy jsou unixové sekundy; dny (servis, termín) v poledne UTC.

| Tabulka | Pole | Retence | Role v zásadách |
|---|---|---|---|
| `firma` | uzivatel_id, nazev, telefon, email_odpovedi, zmeneno | do smazání účtu | správce |
| `klienti` | uzivatel_id, nazev, email, telefon, posilat_pripominky, jazyk, poznamka, vytvoreno, smazano | do smazání; smazané 30 dní k vrácení, pak trvale pryč | zpracovatel |
| `vrata` | uzivatel_id, klient_id, oznaceni, druh, adresa, vyrobce_pohonu, model_pohonu, vyrobni_cislo, rok_montaze, interval_mesicu, posledni_servis_pred, pristi_servis, stitek_kod, vytvoreno, smazano | dtto | zpracovatel |
| `servisy` | uzivatel_id, vrata_id, datum, druh, technik, body (JSON), zavady, vysledek, vytvoreno, smazano | dtto | zpracovatel |
| `pripominky_servisu` | uzivatel_id, vrata_id, klient_id, termin, odeslano, kanal | do smazání vrat nebo účtu | zpracovatel |
| `odhlasene_adresy` (migrace 0008) | otisk adresy (SHA-256), uzivatel_id vždy NULL, vytvoreno | 5 let od odhlášení | správce (oprávněný zájem) |
| `odhlasovaci_odkazy` (migrace 0009) | otisk_tokenu (SHA-256 náhodného tokenu), uzivatel_id odesílatele, otisk_adresy, vytvoreno, vyprsi | 1 rok, dřív při smazání účtu | zpracovatel |

Trvalé odstranění po 30 dnech dělá `uklid()` v `gatelog.js` při zápisu téhož
účtu (bez plánovače). V prohlížeči jen koncept zápisu servisu (`koncept-servis`).

## API (`functions/api/`)

Každý handler ověřuje přihlášení (401), produktové hlídá předplatné (402),
SQL filtruje `uzivatel_id`, cizí id vrací 404, chyby nesou `kod`.

- `GET/PUT /api/firma`
- `GET/POST /api/klienti`, `GET/PUT/DELETE /api/klienti/:id`, `POST /api/klienti/:id/obnovit`
- `GET/POST /api/vrata` (nový klient může přijít v těle), `GET/PUT/DELETE /api/vrata/:id`, `POST /api/vrata/:id/obnovit`
- `POST /api/servisy`, `GET/DELETE /api/servisy/:id`, `POST /api/servisy/:id/obnovit`
- `GET /api/terminy` — po termínu / tento měsíc / příští měsíc, průvodce, poslední připomínky
- `POST /api/pripominky {vrata_ids?}` — jeden e-mail na klienta (Resend, Reply-To = firma),
  každý (vrata, termín) jen jednou, nejvýš 100 e-mailů denně; ve vývojovém režimu,
  v ukázkovém účtu a pro adresy `@example.cz/.com` se jen zapíše, nic neodejde
- `GET /api/stitek?k=KOD` — **veřejné, jen čtení** (`verejna_api`), limit dotazů na adresu
- `GET /api/odhlaseni-pripominek?t=TOKEN` — **veřejné**, náhodný token z připomínky →
  zapíše otisk adresy příjemce do seznamu odhlášených (volá ho tlačítko na
  `web/odhlaseni.html`, ne otevření odkazu)

## Ochrana připomínek před zneužitím (bezpečnostní recenze)

Připomínky odcházejí z odesílatele SimteGenu lidem, kteří nejsou naši zákazníci,
a zkušební účet si založí kdokoli. Proto:

- **Stropy:** nejvýš 20 volání odeslání za hodinu na účet. Denně 10 e-mailů na účet
  ve zkušebním období, 100 s předplatným. Rozpočet účtu se bere atomicky v D1
  (`vLimitu`) těsně před každým e-mailem, takže souběžné požadavky nevidí každý plný
  rozpočet; pokus, který Resend odmítne, se započítá taky. Na produkt dva oddělené
  denní stropy: 200 pro všechny zkušební účty dohromady a 1000 pro placené. Strop
  se počítá až poté, co ho povolil rozpočet účtu, takže účet bez rozpočtu ho opakovaným
  voláním nevyčerpá a zkušební účty nesáhnou na strop placených. Za placený se účet
  bere jen se skutečně zaplaceným obdobím (`plati_do` v tabulce `predplatne`, zapisuje
  ji jen platební workflow). Ochranná lhůta šablony po nezaplacené objednávce dává
  dál přístup do aplikace, ale pro připomínky platí limity zkušebního účtu.
- **Texty od zákazníka bez odkazů:** název firmy, označení a adresa vrat jdou do
  předmětu i těla e-mailu (a na veřejný štítek) bez URL, e-mailových adres, domén
  a odřádkování (`bezOdkazu` v `gatelog.js`). Podpis je název a telefon (ověřený tvar).
- **Reply-To** jen na přihlašovací e-mail účtu (ověřený přihlašovacím odkazem), nikdy
  na adresu z formuláře. Pole „E-mail na štítku a v protokolu“ do připomínky nejde.
- **Odhlášení:** každý e-mail má odkaz a hlavičku `List-Unsubscribe` na stránku produktu
  `/odhlaseni?t=…`. **Token v odkazu je náhodný** (32 bajtů, nový pro každý odeslaný
  e-mail), v databázi jen jeho SHA-256 otisk s otiskem adresy příjemce (tabulka
  `odhlasovaci_odkazy`, migrace 0009, platí rok). Kdo zná cizí e-mail, odkaz si
  nespočítá; neznámý token vrací 404 a nic nezapíše. Odhlášená adresa (jen SHA-256
  otisk, tabulka `odhlasene_adresy`, 5 let) nedostane připomínku od žádného účtu;
  klientovi se v účtu vypnou připomínky.
  Endpoint zapisuje přes GET, protože šablona veřejným endpointům produktu jiný zápis
  nedovolí; zápis jen zastaví připomínky a je omezený na adresu sítě i počet řádků denně.
- **QR štítek** nese jen označení vrat, kód a firmu — jméno klienta ne.

## Akceptační scénáře (`uat/scenare.json`)

1. Servisák A zapíše servis před 340 dny a v `GET /api/terminy` vidí vrata k připomenutí s vypočteným termínem.
2. Servisák A odešle připomínku — odpověď hlásí 1, druhé odeslání pro týž termín 0.
3. Nepřihlášený otevře štítek vrat účtu A — vidí označení, data servisu a telefon firmy, ne jméno ani e-mail klienta.
4. Účet B nevidí vrata, klienty ani servisy účtu A; detail cizích vrat a protokolu končí 404, cizí vrata nezmění ani nesmaže.
5. Servisák A smaže vrata a vrátí je — jsou zpět i s historií servisů.
6. Servisák stáhne data (export obsahuje klienta, vrata, servis), smaže účet a štítek jeho vrat vrací 404.

## Odchylky vynucené šablonou — k potvrzení majitelem

1. **Bez modulu aplikace (sekce `aplikace` v manifestu).** Spec chtěla instalovatelnou
   webovou appku bez Google Play. Šablona ale s modulem vyžaduje soubory Google Play
   (`functions/api/play.js`, `ukazka.js`, entitu `play_nakupy`, cookie `aplikace`)
   a `kontakt_email`, který vyplňuje majitel; kandidát je „jen web“. Modul proto
   zapnutý není. `play/piktogram.svg` a `play/co_je_noveho.txt` jsou připravené na
   pozdější zapnutí. Úvod tím nemá tlačítko „Vyzkoušet ukázku“ (patří modulu);
   ukázková data jdou po přihlášení jedním klepnutím.
2. **Připomínky posílá servisák tlačítkem, ne automaticky** (bez plánovače —
   Pages Functions cron nemají a `.github/` patří člověku). Už ve spec, potvrďte prosím.
3. **Protokol je samostatná obrazovka, ne panel.** `styl.css` panely při tisku skrývá,
   „Vytisknout protokol“ z panelu by vytiskl prázdnou stránku.
4. **Historie servisů a odeslané připomínky jsou seznam řádků, ne `.denik`.** Datum
   (s rokem) se do úzkého sloupce deníku nevejde a přetékalo by přes text.
5. **Připomínka jde měsíc dopředu:** tlačítko pošle připomínky vratům po termínu,
   s termínem tento i příští měsíc (velké číslo dál = po termínu + tento měsíc).
   Na konci měsíce by jinak „tento měsíc“ znamenal den nebo dva.
6. **Anglické zásady u služby Resend zatím připomínky klientům nezmiňují — potřebuje
   změnu šablony.** Generátor `vykresli_zasady.py` bere u Resendu pevnou anglickou
   větu šablony (`_EN_SLUZBY`). Úpravu generátoru v tomto repozitáři stavba přepsala
   (generátor se obnovuje ze šablony), takže vygenerované `web/privacy.html`
   a `web/data-processing-agreement.html` dnes u Resendu uvádějí jen e-maily k účtu.
   Manifest už nese anglický účel `ucel_en` u Resendu; SimteGen musí do generátoru
   v šabloně doplnit, aby `ucel_en` služby použil místo pevné věty (např.
   `ucel = s.get("ucel_en") or …` u obou výpisů služeb), a zásady přegenerovat.
   Do té doby: české zásady a česká zpracovatelská smlouva jsou úplné a anglická
   část pro zpracovatele (entita `pripominky_servisu`) připomínky e-mailem uvádí,
   chybí jen u Resendu jako jejich přenašeče. **Před vydáním do zahraničí opravit.**
7. **Scénář 6 běží v CI na účtu B:** scénář šablony maže na konci účet A a po smazání
   by další kroky účtu A neprošly. Obsah scénáře je stejný.
8. **Ukázková data neposílají e-maily:** adresy `@example.cz` se při odeslání připomínek
   jen zapíšou (ochrana pověsti odesílací domény).
9. **Hlavní akce v toku stránky nahoře, ne v `.lista-dole`.** Na telefonu se `.lista-dole`
   i spodní menu šablony lepí ke spodnímu okraji a menu tlačítko zakrývalo („Zapsat
   servis“, „Přidat vrata“ pod položkou Vrata — naměřeno u person). Vrata mají nahoře
   „Přidat vrata“ a vedle „Přidat klienta“ (po uložení klienta se otevře formulář jeho
   prvních vrat), detail vrat má pod údaji „Zapsat servis“ a „Protokol posledního
   servisu“, protokol má „Vytisknout protokol“ nad sebou, zápis servisu „Uložit servis“
   na konci formuláře. Chybí-li údaje firmy, vyplní se přímo v okně „Odeslat připomínky“
   a připomínky odejdou týmž klepnutím. „Náhled štítku“ se otevírá ve stejném okně.
10. **Fotky protokolů, import z Excelu, tým, SMS a objednání servisu ze štítku** nejsou
   ve v1 (viz „vynechano“ ve schválené spec).

## Jak to ověřit

Na telefonu otevřít náhled větve → přihlásit se (vývojový odkaz) → Termíny →
„Naplnit ukázkovými daty“ → Účet: vyplnit název firmy a telefon → Termíny:
„Odeslat připomínky“ (panel s počtem, toast, řádky „Připomenuto dnes“; podruhé nic)
→ Vrata → SVJ Lipová 12 → Garáž 1 → „Zapsat servis“ (jeden bod Závada) → toast
s příští prohlídkou → „Náhled štítku“ / naskenovat QR jiným telefonem → protokol
„Vytisknout protokol“ → v Účtu přepnout jazyk na English. Tablet 820 px a notebook
1440 px: Vrata seznam vlevo, detail vpravo; Termíny tabulka a boční sloupec.
