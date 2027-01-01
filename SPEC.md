# Specifikace — build 46

Pět drobných oprav v běžícím Gatelogu: výsledek bodu v protokolu na jednom řádku, e-mail klienta v detailu vrat, zmizení staré chyby po přepnutí druhu servisu, sloupec Stav jen když má co říct a méně slov na Zápisu servisu a Vratech. Mění se jen web, česky i anglicky. Databáze, API, přihlášení, platby, zásady, texty záznamu v obchodě a výpočet termínů zůstávají.

## Placená hodnota (proč přijde druhý nákup)
Platí se za evidenci vrat, historii servisů a hlídání termínů prohlídek s připomínkami klientům; záznamů a termínů přibývá s každým klientem, proto firma předplatné obnovuje.

## Design (obrazovky, navigace, stavy)
BARVA PRODUKTU
Modrá #2b5bd7, v tmavém režimu #7fa2ff, beze změny. Určil ji majitel, na papíře #f6f4ef má kontrast asi 5,3:1. Nová barva, třída ani ikona nepřibývá, styl.css a produkt.css se nemění.

NAVIGACE
Termíny, Vrata, Účet beze změny. K uložené prohlídce vedou 3 klepnutí.

1. PROTOKOL (přehled, dokument k tisku)
- V tabulce kontrolních bodů drží pravý sloupec (V pořádku, Závada, Nehodnoceno) vždy jeden řádek. Zalamuje se název bodu vlevo.
- Stejné pravidlo platí na telefonu, v tisku i v PDF. Horní tabulka s údaji se dál zalamuje, protože kontakt firmy může být dlouhý.
- Hlavní akce: žádná, obrazovka je ke čtení. Tisk a smazání zůstávají pod „Více“.
- Stavy: načítání = kostra, chyba = hláška s radou. Prázdný stav nemá.

2. DETAIL VRAT (přehled)
- Hned vidět: označení vrat, pod ním klient a adresa, na dalším řádku e-mail klienta, pak druh a pohon.
- Bez e-mailu tam stojí „Bez e-mailu“ / „No e-mail“, stejná slova jako v Termínech. Dlouhá adresa se zalomí.
- Hlavní akce „Zapsat servis“, vedlejší „Odeslat připomínku“, sbalený QR štítek. Beze změny.
- Stavy: bez historie „Zatím žádný servis.“, načítání = kostra, chyba = hláška a „Zpět na vrata“.

3. ZÁPIS SERVISU (formulář)
- Jedno hlavní tlačítko, které říká, co uloží. Chování polí zůstává.
- Po přepnutí Prohlídka, Oprava, Montáž hláška „Vyberte výsledek.“ i červený rámeček zmizí. Vrátí se až při uložení bez výsledku, ne při pouhém opuštění pole.
- Méně slov po otevření:
  • odkaz zpět zní „Zpět“ / „Back“, čtečka dál řekne „Zpět na vrata“ / „Back to the gate“;
  • první bod zní „Mechanika“ / „Mechanics“, v protokolu zůstává celý název se závorkou;
  • anglický nadpis „Service · Garage 1“ místo „Log a service · Garage 1“;
  • anglická nápověda „Not checked: tap name.“
- Součet slov po otevření: česky 47 (bylo 53), anglicky 49 (bylo 59). Oprava a Montáž mají kolem 23 slov.
- Zůstává věta „Servisní záznam, nenahrazuje revizi podle předpisů.“, nápověda k Nehodnoceno i stav Nehodnoceno.
- Stavy: nový zápis nemá nic předem označené, chyba je u pole, rozepsaný zápis zůstává v zařízení, úspěch ukáže datum příští prohlídky.

4. VRATA (přehled)
- Popisek „Hledat“ nad polem není vidět, jméno pole pro čtečku zůstává. Text v poli nově sám říká, co dělá: „Hledat klienta, vrata, adresu, pohon“ / „Search client, gate, address, drive“.
- Řádek vrat má označení, pohon a datum. Druh (Sekční vrata…) se v seznamu ukáže, jen když vrata nemají vyplněný pohon. Jinak je o klepnutí dál v detailu.
- Počty klientů a vrat zůstávají, stejně jako hlavní „Přidat vrata“ a vedlejší „Přidat klienta“.
- Stavy: prázdná evidence, načítání, chyba a „Nic neodpovídá hledání.“ beze změny.

5. TERMÍNY (přehled, úvodní obrazovka)
- Každá tabulka (Po termínu, Tento měsíc, Příští měsíc) ukáže sloupec Stav, jen když ho má aspoň jeden právě zobrazený řádek. Jinak zmizí i nadpis a místo dostane klient.
- Po „Vše →“ se rozhodne znovu podle všech řádků. Odkaz Zavolat je jen u vrat bez e-mailu, ta stav mají, takže nezmizí.
- Hlavní akce „Odeslat připomínky“, telefon a stavy beze změny.

TABLET A NOTEBOOK
Rozložení zůstává: Termíny tabulka vlevo a číslo s akcí vpravo, Vrata seznam vlevo a detail vpravo, Zápis servisu body vlevo a výsledek vpravo. Seznam vlevo u detailu je týž jako ve Vratech, takže se zkrátí stejně.

## Jednoduchost
- Hlavní úkol: U vrat, kterým končí termín, zapíšu prohlídku bez závad, uložím ji a vidím datum příští prohlídky.
- Klepnutí k němu: 3
- Schované: Vrata: druh vrat s vyplněným pohonem je o klepnutí dál v detailu vrat
- Schované: Vrata: popisek „Hledat“ je jen pro čtečku, viditelně to říká text v poli
- Schované: Zápis servisu: výčet „pružiny, lanka, závěsy, kladky“ u Mechaniky je v protokolu a v nápovědě
- Schované: Termíny na tabletu a počítači: sloupec Stav je skrytý, když v dané tabulce není žádný stav
- Schované: Beze změny: Datum a Technik v rozbalovacím řádku, tisk a smazání protokolu pod „Více“, štítek pod „QR štítek“
- Nestaví se: Odkaz na napsání e-mailu z detailu vrat: zadání chce e-mail jen vidět, připomínka má vlastní tlačítko.
- Nestaví se: Zkrácení názvů kontrolních bodů v protokolu: tiskne se pro klienta a zadání ho měnit nechce.
- Nestaví se: Zkrácení věty „Servisní záznam, nenahrazuje revizi podle předpisů.“ ani její anglické podoby: musí zůstat.
- Nestaví se: Zkrácení textů tlačítka uložení: říkají přesně, co se uloží.
- Nestaví se: Jiné zacházení s chybou u popisu, data a dalších polí: zadání jmenuje jen výsledek.
- Nestaví se: Změna řádků Termínů na telefonu: stav se tam už teď ukazuje jen u výjimek.
- Nestaví se: Nový druh testů v prohlížeči: scénáře zůstávají v dosavadním formátu, obrazovku ověří postup výše.

## Plán
1. PROTOKOL (web/aplikace.js, radekUdaju a nactiProtokol): řádky kontrolních bodů dostanou u výsledku white-space: nowrap přímo na buňce, název vlevo se dál zalamuje. Styl je na prvku, takže platí i pro tisk a PDF. Tabulka údajů nad body se nemění.

2. DETAIL VRAT (web/index.html, web/aplikace.js):
   - Mezi #detail-podnadpis a #detail-pohon přibude řádek #detail-email (třída popisek, zalamování dlouhé adresy).
   - vykresliDetail do něj přes textContent vypíše v.klient.email, jinak stávající text stav.bez_emailu. API e-mail už vrací.
   - Štítek, jeho tisk, web/stitek.html ani protokol se nemění.

3. ZÁPIS SERVISU, chyba výsledku (web/aplikace.js):
   - Při klepnutí na jiný druh se po přepnutí smaže chyba jen u pole Výsledek: pole se na okamžik zbaví povinnosti, vyvolá se na něm change (simtegen.js hlášku, rámeček i chybu ze serveru sám uklidí) a povinnost se vrátí.
   - Nepoužít fServis.hotovo(), smazalo by rozepsaný zápis. Vybraná hodnota, popis i označené body zůstávají jako dosud.
   - Opuštění pole Výsledek už chybu nevyvolá (focusout z něj nedojde k formuláři). Kontrola při uložení zůstává.
   - simtegen.js se nemění.

4. TERMÍNY (web/aplikace.js, vykresliSekci a radekTabulky): z právě zobrazených řádků se zjistí, zda má některý textStavu. Když ne, skryje se poslední nadpis tabulky a buňka stavu se nevykreslí. Počítá se pro každou tabulku zvlášť a znovu po „Vše →“, „Méně“ a po odeslání připomínek.

5. MÉNĚ SLOV (web/index.html, web/aplikace.js, web/texty.js):
   - Zápis servisu: nový klíč pro „Zpět“ / „Back“, aria-label zůstává servis.zpet. Protokol má dál „Zpět na vrata“.
   - Zápis servisu: nový klíč s krátkým názvem prvního bodu. bod.mechanika se nemění, používá ho protokol a popisek tlačítka Závada pro čtečku.
   - Anglicky servis.titulek, servis.titulek_vrat a servis.napoveda_body podle návrhu. České znění těchto klíčů se nemění.
   - Vrata: label pole hledání dostane třídu jen-ctecka, vrata.hledat_priklad nové znění v obou jazycích i v HTML.
   - Vrata: vykresliSeznam vypíše druh, jen když chybí výrobce i model pohonu.

6. NÁPOVĚDA (napoveda.json česky i anglicky, přegenerovat web/napoveda.html):
   - Jak zapsat servis: „Mechanika zahrnuje pružiny, lanka, závěsy a kladky. V protokolu je to vypsané.“
   - Jak přidat klienta a vrata: e-mail klienta je vidět v detailu vrat.

7. SCÉNÁŘE (uat/scenare.json): doplnit tři scénáře pro body 2 až 4 podle akceptace. Spouštějí se proti API, hlídají tedy data, ze kterých obrazovka vychází, a stav uložených záznamů. Stávající scénáře zůstávají.

8. DOKUMENTACE: SPEC.md a README.md s číslem aktuální stavby, v textu žádné jiné číslo. play/co_je_noveho.txt česky do 500 znaků.

DATOVÝ MODEL
Beze změny: žádná tabulka, sloupec, migrace ani retence. Manifest, zásady, podmínky a play/zaznam.json zůstávají. Nevzniká nové zpracování údajů ani příjemce.

## Soubory
- web/aplikace.js (protokol, e-mail v detailu, chyba výsledku, sloupec Stav, kratší řádky)
- web/index.html (řádek e-mailu, odkaz Zpět, skrytý popisek hledání)
- web/texty.js (texty česky a anglicky)
- uat/scenare.json (tři nové scénáře; spouští uat_kontrola.py v CI)
- napoveda.json (web/napoveda.html z ní vykreslí vykresli_napovedu.py)
- SPEC.md, README.md
- play/co_je_noveho.txt

## Rizika
- MECHANIKA BEZ ZÁVORKY: technik u vrat uvidí jen „Mechanika“, ale protokol dál vypíše „(pružiny, lanka, závěsy, kladky)“. Bez toho se anglická obrazovka pod 50 slov nedostane. Význam vysvětlí nápověda. Chcete-li závorku na obrazovce nechat, čeština vyjde na 51 slov a angličtina na 53.
- ČÍSLO 64 U VRAT: vlastních slov aplikace jsem na ukázkových datech napočítal jen asi 22. Na 64 se dostanu, když se započtou i jména klientů, označení a pohony. Proto zkracuji i druh vrat v řádku: bez něj a bez popisku vyjde česky nejvýš 50 i s těmi jmény, samotných slov aplikace je 8.
- DRUH VRAT V SEZNAMU: u vrat s vyplněným pohonem je nově až v detailu. Hledání podle druhu nešlo ani dosud, nic se tím neztrácí.
- SLOVA PO OZNAČENÍ ZÁVADY: limit 50 platí pro obrazovku po otevření. Když technik označí závadu a nehodnocený bod, přibude popis, výsledek a delší tlačítko: česky nejvýš asi 52 slov, anglicky asi 57. Tyto texty nezkracuji, říkají, co se uloží.
- OPUŠTĚNÍ POLE VÝSLEDEK: dosud chyba naskočila i bez uložení. Nově jen při uložení, jak zadání žádá.
- SCÉNÁŘE V UAT volají API, ne prohlížeč. Zmizení chyby a sloupce se proto musí ověřit i na obrazovce podle postupu níž.
- SNÍMKY V OBCHODĚ: texty záznamu se nemění, ale vydání může obrazovky vyfotit znovu, protože vypadají jinak.
- SOUČTY SLOV jsou spočítané z textů, ne změřené. Potvrdí je měření při stavbě.

## Jak ověřit
NA TELEFONU 390 px (náhled, „Vyzkoušet ukázku“)
1. Vrata, Garáž 1, v historii starší prohlídka se závadou: „V pořádku“ i „Závada“ jsou na jednom řádku, dlouhý název se zalomí vlevo. U Dvořákových, Garáž u domu, totéž pro „Nehodnoceno“. Pak Více, „Vytisknout protokol“ a zkontrolujte náhled PDF.
2. Detail Garáž 1: pod klientem a adresou je vybor.lipova@example.cz. Detail Garáž u domu: „Bez e-mailu“. Otevřete QR štítek, Náhled štítku a protokol: e-mail klienta tam není.
3. Zapsat servis, Oprava, uložit bez výsledku: objeví se „Vyberte výsledek.“ Přepněte na Montáž: chyba zmizí. Klepněte do výsledku a zase ven: chyba se nevrátí. Uložte bez výsledku: je zpět. Zkuste i Prohlídka a zpět na Opravu. Rozepsaný popis musí zůstat.
4. Vrata: nad polem není popisek, v poli je „Hledat klienta, vrata, adresu, pohon“ a text se vejde i na 360 px. Počty klientů a vrat jsou vidět. Čtečka pole přečte jako „Hledat“.

NA TABLETU A POČÍTAČI
5. Termíny: Po termínu nemá sloupec Stav ani nadpis. Tabulka, kde jsou Dvořákovi, ho má s „Bez e-mailu“ a Zavolat. Odešlete připomínky: Stav se objeví i u připomenutých vrat.

OBOJÍ JAZYK A MĚŘENÍ
6. Totéž anglicky. Zápis servisu (Prohlídka, Oprava, Montáž po otevření) a Vrata mají nejvýš 50 slov česky i anglicky.
7. Po opravě zůstane datum příští prohlídky stejné, po prohlídce a montáži se posune.

ÚKOLY PRO ZKOUŠEJÍCÍ
- Přidejte vrata: klient „Novákovi“, e-mail novakovi@example.cz, označení vrat „Garáž 1“, druh Sekční vrata. Uložte a v detailu najděte e-mail klienta.
- Přidejte vrata: klient „Pan Kolář“ bez e-mailu, označení vrat „Brána u silnice“, druh Posuvná brána. V detailu ověřte „Bez e-mailu“.
- U vrat „Garáž 1“ zapište prohlídku bez závad a najděte datum příští prohlídky.
- U vrat „Brána u silnice“ zapište opravu s popisem „Výměna fotobuňky“ a výsledkem Vyhovuje.

V CI jsou zelené uat_kontrola.py, kontrola_jazyku.py, kontrola_manifestu.py a vizuální kontrola.

## Akceptační scénáře (CI je spustí proti API)
- Servisák A — otevře detail vrat klienta s e-mailem a detail vrat klienta bez e-mailu — u prvního vidí jeho e-mail, u druhého „Bez e-mailu“ (API vrátí e-mail, nebo prázdnou hodnotu).
- Návštěvník bez přihlášení — otevře QR štítek vrat klienta s e-mailem — vidí označení vrat a kontakt na firmu, e-mail ani jméno klienta ne; e-mail klienta není ani v protokolu, který otevře servisák A.
- Servisák A — zkusí uložit opravu bez výsledku, přepne na montáž a zkusí to znovu, pak výsledek vybere — při obou pokusech dostane „Vyberte výsledek.“ a nic se neuloží, napotřetí se uloží právě jeden záznam.
- Servisák A — otevře Termíny s vraty klienta s e-mailem bez odeslané připomínky a s vraty klienta bez e-mailu — první nemají žádný stav, druhá jsou označená jako bez e-mailu, a po odeslání připomínky mají stav i první.
- Servisák A — zapíše po prohlídce opravu — vidí stejný termín příští prohlídky jako předtím, posune ho až další prohlídka nebo montáž.
- Servisák B — zkusí otevřít vrata, protokol a Termíny účtu A — neuvidí jeho vrata, klienty ani jejich e-maily.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._