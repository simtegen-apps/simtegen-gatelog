# Specifikace — build 45

Build 45 zjednoduší obrazovky Gatelogu podle standardu 5: Zápis servisu, Přidat vrata, Termíny, detail vrat, protokol a Účet. Běžnou prohlídku technik uloží jedním tlačítkem, které přesně říká, co zapíše. Termín příští prohlídky nově posouvá jen prohlídka a montáž, oprava ne, a migrace podle toho opraví i dosavadní termíny. Ukládané údaje, ceny, manifest zpracování a právní texty zůstávají.

## Placená hodnota (proč přijde druhý nákup)
Platí se za evidenci vrat, historii servisů a hlídání termínů prohlídek s připomínkami klientům. Záznamů a termínů přibývá s každým klientem, proto firma předplatné obnovuje, a termín, který neposune oprava, je důvod aplikaci věřit.

## Design (obrazovky, navigace, stavy)
BARVA PRODUKTU
Modrá #2b5bd7, tmavý režim #7fa2ff, beze změny. Určuje ji majitel, na papíře #f6f4ef má kontrast asi 5,3:1. Třída .dnes ve styl.css je modrá, ne červená. „Po termínu“ proto dostane barvu přes var(--barva-chyba) nastavenou ze skriptu, protože styl.css ani produkt.css se v produktu nedoplňují.

NAVIGACE
Termíny, Vrata, Účet beze změny. K zápisu servisu vedou z Termínů 2 klepnutí, uložení je třetí.

1. TERMÍNY (přehled, úvodní obrazovka)
- Hned vidět: počet vrat k připomenutí, hlavní akce „Odeslat připomínky“, sekce Po termínu, Tento měsíc a Příští měsíc po 5 řádcích s „Vše →“.
- Řádek: klient tučně, pod ním označení vrat, vpravo datum. Oba názvy se zalomí, nic se neusekne.
- Červené je jen datum po termínu. Ostatní data mají barvu textu.
- Třetí řádek jen u výjimky: „Bez e-mailu“ (s odkazem Zavolat), „Připomenuto 3. 1.“ nebo „Připomínky vypnuté“. Běžné „K připomenutí“ mizí.
- „Připomínky vypnuté“ zadání nejmenuje. Nechávám je, protože jinak by nebylo jasné, proč se vrata nepočítají do čísla nahoře.
- Tablet a notebook: tabulka vlevo, číslo, akce a odeslané připomínky vpravo. Sloupec Stav se plní jen u výjimek.
- Stavy: prázdný = průvodce třemi kroky a „Naplnit ukázkovými daty“, načítání = kostra, chyba = hláška s radou.

2. VRATA (přehled)
- Hlavní akce „Přidat vrata“, jedna vedlejší „Přidat klienta“, hledání a seznam podle klientů.
- Názvy se neusekávají, datum je červené jen po termínu, „Bez termínu“ zůstává.
- Tablet a notebook: seznam vlevo, detail vpravo. Všechny čtyři stavy zůstávají.

3. DETAIL VRAT (přehled)
- Hlavní akce „Zapsat servis“, vedlejší „Odeslat připomínku“ a ikona Upravit.
- Sekce „Příští prohlídka“ (dosud „Příští servis“) s datem a intervalem. Poslední výsledek se ukáže, jen když není „Vyhovuje“.
- Historie: 5 posledních záznamů a „Vše →“, výsledek jen u výjimek. Klepnutí na řádek otevře protokol, samostatné tlačítko „Protokol posledního servisu“ proto odpadá.
- Sbalené „QR štítek“: štítek, „Náhled štítku“ a „Vytisknout štítek“. QR kód se načte až po rozbalení.
- Stavy: bez historie „Zatím žádný servis.“, načítání = kostra, chyba = hláška a „Zpět na vrata“.

4. ZÁPIS SERVISU (formulář přes celou obrazovku)
- Nahoře přepínač Prohlídka, Oprava, Montáž (vzhled .nastroj-tlacitko, aria-pressed). Začíná na Prohlídce.
- Jeden rozbalovací řádek „Dnes · Petr Malý“. Bez technika „Dnes · technik nevyplněn“. Uvnitř jsou pole Datum a Technik.
- Pod ním vždy viditelná věta „Servisní záznam, nenahrazuje revizi podle předpisů.“, v dosavadním znění.
- PROHLÍDKA: krátká nápověda „Nehodnoceno: klepněte na název.“ a 8 kontrolních bodů. Řádek má název a jediné tlačítko „Závada“. Klepnutí na název zapne nebo vypne „Nehodnoceno“, druhé klepnutí na Závada ji zruší. Neoznačený bod nemá žádný stav ani fajfku.
- Popis závad se ukáže jen u závady. Výsledek (Vyhovuje, S výhradou, Nevyhovuje) se ukáže jen při závadě nebo nehodnoceném bodu, bez předvolby a jako povinný.
- Tlačítko: „Vše v pořádku, uložit“, „Uložit: 1 závada, ostatní v pořádku“, „Uložit: 1 nehodnoceno, ostatní v pořádku“. Při obojím „Uložit: 1 závada, 2 nehodnoceno, ostatní v pořádku“. Když je označených všech 8 bodů, „ostatní v pořádku“ zmizí.
- OPRAVA a MONTÁŽ: pole „Popis opravy“ nebo „Popis montáže“ a povinný Výsledek bez předvolby. Kontrolní body jsou sbalené a ukládají se jako nehodnocené. Kdo je rozbalí a označí závadu, uvidí ji i v tlačítku: „Uložit opravu: 1 závada“. Jinak „Uložit opravu“ nebo „Uložit montáž“.
- Tablet a notebook: kontrolní body vlevo, popis, výsledek a tlačítko vpravo.
- Chyby jsou u pole. Rozepsaný zápis zůstává v zařízení i bez signálu. Úspěch: „Servis uložen · příští prohlídka 12. 1. 2028“, bez termínu „Servis uložen · vrata jsou bez termínu“.

5. PŘIDAT VRATA (panel, 5 polí)
- Klient, E-mail klienta, Označení vrat, Druh, Poslední servis. Hlavní „Uložit vrata“, vedlejší „Zrušit“.
- Klient je textové pole s nabídkou známých klientů. Dva klienti stejného jména jsou v nabídce dva řádky rozlišené adresou vrat, e-mailem nebo telefonem.
- Pod polem je vždy vidět, co se stane: „Nový klient“, nebo počet vrat vybraného klienta. Při shodě jména bez výběru: „Založí se nový klient. Stejné jméno už v evidenci máte.“
- E-mail klienta se skryje, když ho vybraný klient má. Když ho nemá, doplní se k němu.
- „Další údaje“: telefon klienta, adresa, výrobce a model pohonu, výrobní číslo, rok montáže, interval prohlídek (předvolba 12 měsíců).
- Upravit vrata je týž panel. Klienta tam jde jen vybrat ze známých a pole se dál jmenuje „Poslední servis před evidencí“. Další údaje jsou otevřené, když v nich něco je. „Smazat vrata“ je pod „Více“.

6. PROTOKOL (přehled)
- Hned vidět protokol. Pod „Více“ jsou „Vytisknout protokol“ (i uložení do PDF) a „Smazat záznam“.
- U opravy a montáže se popis jmenuje „Popis opravy“ nebo „Popis montáže“. Údaje ani stavy bodů na papíře se nemění.

7. ÚČET (rozcestník, 4 řádky)
- Firma (podtitulek název firmy nebo „Doplňte název a telefon“): tři pole a „Uložit údaje firmy“.
- Předplatné („Zkušební období, zbývá 12 dní“): stav, cena, nákup v Google Play, objednávka a souhlasy beze změny slov. Po vypršení je otevřené samo.
- Nastavení (přihlašovací e-mail): jazyk, Přidat na plochu, Odhlásit na všech zařízeních.
- Pomoc („Máte odpověď“, když přišla): Napište nám, Kontakt a nahlášení obsahu, Doporučit kolegovi.
- Přímo pod řádky malé odkazy Odhlásit se, Stáhnout moje data, Smazat účet a všechna data. Patička s právními odkazy zůstává.
- Tablet a notebook: řádky vlevo, odkazy a řádek výrobce vpravo.

PANEL KLIENTA: pole beze změny, „Smazat klienta a jeho vrata“ pod „Více“.
ÚVOD s přihlášením a cenou, panel připomínek a veřejný štítek zůstávají.

## Jednoduchost
- Hlavní úkol: U vrat, kterým končí termín, zapíšu prohlídku bez závad, uložím ji a vidím datum příští prohlídky.
- Klepnutí k němu: 3
- Schované: Zápis servisu: Datum a Technik v jednom rozbalovacím řádku, jeho obsah je vidět v nadpisu řádku
- Schované: Zápis servisu, Prohlídka: Popis závad se ukáže až u závady, Výsledek až u závady nebo nehodnoceného bodu
- Schované: Zápis servisu, Oprava a Montáž: kontrolní body sbalené
- Schované: Přidat a Upravit vrata: telefon klienta, adresa, výrobce a model pohonu, výrobní číslo, rok montáže a interval pod „Další údaje“
- Schované: Přidat vrata: E-mail klienta skrytý, když ho vybraný klient už má
- Schované: Upravit vrata a panel klienta: smazání pod „Více“
- Schované: Detail vrat: štítek, jeho náhled a tisk pod „QR štítek“, starší historie pod „Vše →“
- Schované: Protokol: Vytisknout protokol (i uložení do PDF) a Smazat záznam pod „Více“
- Schované: Účet, Nastavení: jazyk, Přidat na plochu, Odhlásit na všech zařízeních
- Schované: Účet, Pomoc: Napište nám, Kontakt a nahlášení obsahu, Doporučit kolegovi
- Schované: Účet, Předplatné: stav, cena a celá objednávka i se souhlasy, po vypršení otevřené
- Schované: Zůstává vidět přímo na Účtu: Odhlásit se, Stáhnout moje data, Smazat účet a všechna data
- Nestaví se: Automatické slučování klientů se stejným jménem: zadání ho zakazuje, mohlo by spojit dva různé lidi.
- Nestaví se: Přidání nového klienta při úpravě vrat: dnes to nejde a zadání to nechce, klient se tam jen vybírá ze známých.
- Nestaví se: Předvyplnění technika z minulého servisu vrat: mohl to být někdo jiný a záznam by tvrdil nepravdu. Jméno se pamatuje jen během práce, jako dosud.
- Nestaví se: Povinný popis u opravy a montáže: zadání ho jen ukazuje, povinný je výsledek.
- Nestaví se: Nový export evidence: žádný další dnes není. Stažení všech dat zůstává na Účtu a PDF vzniká z tisku protokolu.
- Nestaví se: Zvláštní sekce v Termínech pro vrata bez termínu: najdete je ve Vratech jako „Bez termínu“, další seznam by obrazovku zase zaplnil.
- Nestaví se: Zkrácení názvů kontrolních bodů: tisknou se do protokolu a zadání data měnit nechce.
- Nestaví se: Roční cena v Účtu a změna výpočtu objednávky: zadání nechává výpočty beze změny, patří do samostatné stavby.
- Nestaví se: Úpravy úvodu, panelu připomínek a veřejného štítku: zadání je nejmenuje a fungují.

## Plán
1. TERMÍN (gatelog.js): v prepocitejTermin se do dotazu na poslední servis přidá podmínka druh IN ('prohlidka','montaz'). Datum servisu před evidencí a interval se počítají jako dosud. Jinde se výpočet nemění, všechna ostatní místa čtou uložené vrata.pristi_servis.

2. MIGRACE db/migrace/0010_termin_bez_oprav.sql:
   - Jeden UPDATE sloupce vrata.pristi_servis, jen u vrat s aspoň jednou nesmazanou opravou. Zahrne i smazaná vrata, aby po obnovení měla správný termín.
   - Základ je novější z dat: poslední nesmazaná prohlídka nebo montáž, posledni_servis_pred. K němu se přičte interval vrat. Když chybí vše, uloží se NULL, tedy „Bez termínu“.
   - Konec měsíce musí vyjít stejně jako v pridejMesice (31. 8. + 6 měsíců = 28. nebo 29. 2.), výsledek je poledne UTC. Samotné date('+N months') v SQLite přetéká do dalšího měsíce. Proto se počítá první den cílového měsíce a menší z čísel: den základu, poslední den měsíce.
   - Migrace přepisuje data, takže potřebuje PODPIS MAJITELE (kontrola_migraci.py, schvalene.json). Bez něj CI neprojde. Stavitel schvalene.json needituje.

3. SERVER, zápis servisu (functions/api/servisy/index.js):
   - Chybějící bod se dál ukládá jako nehodnocený.
   - Je-li aspoň jeden bod závada nebo nehodnoceno a výsledek chybí nebo je neplatný, vrátí se 422 s kódem vysledek_chybi a nic se neuloží. Platí pro všechny tři druhy, u opravy a montáže tedy vždy.
   - Všechny body v pořádku bez výsledku = vyhovuje. Dosavadní pravidlo o popisu závad zůstává.

4. SERVER, přidání vrat (functions/api/vrata/index.js): POST s klient_id přijme navíc nepovinné klient_email a klient_telefon. Ověří je a doplní jen do prázdných polí klienta téhož účtu, vyplněné nikdy nepřepíše. Jméno bez klient_id vždy založí nového klienta, podle jména se nic nespojuje.

5. ZÁPIS SERVISU (web/index.html, web/aplikace.js): obrazovka podle návrhu.
   - Stav bodu drží skryté přepínače se jmény bod_*, aby fungoval koncept a rozepsané závady z minulé verze se vrátily. Staré „ok“ se načte jako neoznačeno.
   - Výsledek dostane nové jméno pole, aby se z konceptu nevrátila stará předvolba „Vyhovuje“.
   - Skrytý popis ani výsledek se neodesílá.

6. PŘIDAT A UPRAVIT VRATA: pole Klient s nabídkou (role combobox a listbox, šipky, Enter, Escape, názvy pro čtečku). Data bere z /api/vrata, které je už vrací. „Přidat klienta“ po uložení dál otevře vrata s vybraným klientem.

7. TERMÍNY, VRATA, DETAIL, PROTOKOL A ÚČET podle návrhu. Krok průvodce „Vyplnit“ musí otevřít řádek Firma a dát kurzor do názvu. Pruh zkušební doby musí otevřít řádek Předplatné. Karta #predplatne-karta zůstane uvnitř .rozcestnik kvůli odstoupení od smlouvy.

8. TEXTY (web/texty.js, česky i anglicky): popisky tlačítka uložení jako celé věty s počty, hlášky o klientovi, podtitulky Účtu, chyba.vysledek_chybi („Vyberte výsledek.“ / „Choose a result.“). Nepoužité klíče pryč.

9. NÁPOVĚDA (napoveda.json, česky i anglicky), přegenerovat web/napoveda.html:
   - zápis servisu a pravidlo „Termín posouvá prohlídka a montáž, oprava ne“;
   - přidání klienta a vrat;
   - kde je tisk, štítek a mazání (Více, QR štítek);
   - kde je v Účtu jazyk, přidání na plochu, odhlášení všude, kontakt a doporučení.

10. UKÁZKA (play/ukazka.json): oprava u „Dílna — vrata 1“ bude novější než poslední prohlídka a s nehodnocenými body. Na ukázce tak bude vidět, že oprava termín neposunula.

11. MANIFEST: jen snímky pro obchod. Kliknutí na #detail-protokol nahradí první řádek historie. Přegenerovat play/zaznam.json a web/ukazka.json.

12. TESTY (uat/scenare.json): nové scénáře podle akceptace. Stávající zápisy s prázdnými body dostanou výsledek, protože bez něj je server nově odmítne. Jejich smysl se nemění.

13. DOKUMENTACE: SPEC.md a README.md s číslem build 45, play/co_je_noveho.txt česky do 500 znaků. Musí říct, že termíny posunuté opravou se vrátily podle poslední prohlídky a že vrata jen s opravou jsou bez termínu.

DATOVÝ MODEL
Žádná nová tabulka, sloupec ani retence. Mění se jen hodnoty vrata.pristi_servis. Popis opravy se ukládá do dosavadního pole servisy.zavady. Nepřibývá zpracování údajů ani příjemce, zásady a podmínky se nemění.

## Soubory
- gatelog.js (pravidlo termínu v prepocitejTermin)
- db/migrace/0010_termin_bez_oprav.sql (nový; jednorázový přepočet termínů, spustí ho krok migrací v CI po podpisu majitele)
- functions/api/servisy/index.js (výsledek povinný při závadě nebo nehodnoceném bodu)
- functions/api/vrata/index.js (doplnění prázdného e-mailu a telefonu známého klienta)
- web/index.html (Zápis servisu, Přidat vrata, detail, protokol, Účet)
- web/aplikace.js (chování změněných obrazovek)
- web/texty.js (texty česky a anglicky)
- napoveda.json (web/napoveda.html z ní vykreslí vykresli_napovedu.py)
- play/ukazka.json (web/ukazka.json z ní vykreslí vykresli_aplikaci.py)
- data-manifest.json (jen kliknutí u snímků protokolu a detailu vrat; z něj se přegeneruje play/zaznam.json)
- uat/scenare.json (nové scénáře a doplněný výsledek ve stávajících; spouští uat_kontrola.py v CI)
- SPEC.md, README.md (build 45)
- play/co_je_noveho.txt

## Rizika
- PODPIS MIGRACE: migrace přepisuje data, bez schválení majitele CI neprojde a stavba se nenasadí.
- TERMÍNY SE ZÁKAZNÍKŮM POSUNOU: vrata, která oprava odsunula, se mohou hned ukázat po termínu. Vrata jen s opravou budou bez termínu, zmizí z Termínů a zůstanou ve Vratech jako „Bez termínu“. Řekne to co_je_noveho.txt i nápověda. Žádný e-mail sám neodejde, připomínky posílá jen zákazník.
- PŘIPOMÍNKY: poslaná připomínka platí pro konkrétní termín. Když se termín vrátí na datum, které už bylo připomenuto, aplikace to pozná. Pro jiný termín půjde poslat nová.
- CHVÍLE MEZI MIGRACÍ A NASAZENÍM: oprava zapsaná v těch minutách ještě ve staré verzi termín posune. Spraví ho další zápis, úprava nebo smazání u těch vrat.
- POČET SLOV: Zápis servisu bude asi na 60 slovech místo 50. Dělá to osm názvů bodů a osm tlačítek Závada. Názvy nezkracuji, tisknou se do protokolu.
- KLEPNUTÍ NA NÁZEV není samo zřejmé, proto je nad body jedna krátká nápověda.
- STEJNÁ JMÉNA: kdo napíše známé jméno a nevybere ho z nabídky, založí druhého klienta. Řádek pod polem na to předem upozorní.
- STARŠÍ OTEVŘENÁ VERZE v telefonu posílá výsledek vždy, takže ukládat půjde dál.
- ROČNÍ CENA (mimo zadání): objednávka na 12 měsíců dnes násobí měsíční cenu a roční položku ceníku nepoužije. Zadání zakazuje měnit výpočty, proto roční cenu v Účtu nepřidávám, slibovala by něco jiného, než objednávka spočítá. Doporučuji samostatnou malou stavbu.

## Odchylky po stavbě (k potvrzení)
- Číslo stavby je v celém dokumentu 45, schválený text uváděl v nadpisu 45 a dál 44.
- Snímek „Servisní historie a QR štítek“ pro obchod klepne navíc na „QR štítek“, protože štítek je nově sbalený a snímek by ho neukázal.
- Přidat vrata s jediným klientem v evidenci ho už předem nevybere. Pole je prázdné a klient je v nabídce po klepnutí do něj.
- Nabídka klientů v Přidat vrata je seznam tlačítek přímo pod polem, hledá i podle adresy, e-mailu a telefonu a nezmizí při odchodu z pole. Modeloví zákazníci v ní dřív klienta nedokázali vybrat.
- Pod polem Klient přibyly dvě věty: „Známého klienta vyberte z nabídky, jinak se založí nový.“ a v prázdné evidenci „Nový klient. V evidenci zatím žádný není.“ Upozornění na stejné jméno nově dodává „můžete ho vybrat z nabídky“.
- Prázdná evidence ve Vratech neukazuje hledání, jen „Přidat vrata“ a „Naplnit ukázkovými daty“.
- Pod otevřeným panelem nejde stránku ovládat a odkazy „Upravit“ u klientů jsou po tu dobu skryté.
- U opravy a montáže je nad rozbalenými body věta „Neoznačené body se uloží jako nehodnocené.“ a klepnutí na název tam nic nedělá.
- Řádek výrobce je jen v Účtu. Šablona ho kreslí na jediné místo, z patičky úvodu proto zmizí.

## Jak ověřit
NA TELEFONU (náhled, „Vyzkoušet ukázku“)
1. Termíny: klient a vrata jsou na dvou řádcích a celé. Červené je jen datum po termínu. U běžných řádků není žádný stav.
2. Klepněte na Garáž 1, „Zapsat servis“, „Vše v pořádku, uložit“. Zpráva ukáže příští prohlídku za rok. Jsou to 3 klepnutí.
3. Nový zápis: nic není předem označené. U Fotobuněk klepněte na Závada. Tlačítko řekne „Uložit: 1 závada, ostatní v pořádku“ a objeví se popis a výsledek bez předvolby. Bez výsledku uložit nejde.
4. Závadu zrušte a klepněte na název bodu. Tlačítko řekne „Uložit: 1 nehodnoceno, ostatní v pořádku“, popis chybí, výsledek je povinný.
5. Zapněte Oprava: body jsou sbalené, výsledek není vybraný. Uložte ji a zkontrolujte, že datum příští prohlídky zůstalo stejné.
6. Vrata, „Přidat vrata“: napište „SVJ“ a vyberte SVJ Lipová 12. Pole pro e-mail zmizí. Pak napište „Dvořák“, klepněte na Dvořákovi, vyplňte e-mail dvorak@example.cz a označení a uložte. E-mail je pak u klienta pod „Upravit“ a Dvořákovi jsou ve Vratech jen jednou. Nakonec napište celé jméno bez výběru: aplikace upozorní, že založí nového klienta.
7. Protokol otevřete z historie vrat. Tisk a smazání jsou pod „Více“. Štítek je v detailu pod „QR štítek“.
8. Účet: 4 řádky a pod nimi Odhlásit se, Stáhnout moje data, Smazat účet. Odhlásit na všech zařízeních je v Nastavení, kontakt a doporučení v Pomoci.
9. Totéž projděte anglicky a na šířce tabletu a notebooku.

MIGRACE (před podpisem)
10. Na místní databázi s dosavadními migracemi a daty spusťte 0010 a porovnejte s prepocitejTermin:
   - prohlídka a novější oprava;
   - jen oprava (bez termínu);
   - oprava a datum před evidencí;
   - montáž po prohlídce;
   - smazaná prohlídka;
   - 31. den v měsíci a přestupný rok s intervaly 3, 6, 12 a 24.
   Vrata bez opravy se nesmí změnit.

V CI: uat_kontrola.py, kontrola_jazyku.py, kontrola_manifestu.py a vizuální kontrola jsou zelené.

## Akceptační scénáře (CI je spustí proti API)
- Servisák A s vraty po prohlídce — zapíše k nim novější opravu s výsledkem — vidí stejný termín příští prohlídky jako před opravou, a teprve montáž nebo další prohlídka ho posune.
- Servisák A s vraty bez prohlídky a bez data servisu před evidencí — zapíše jen opravu — vidí vrata bez termínu; když datum servisu před evidencí mají, termín se počítá z něj.
- Servisák A — pošle prohlídku se závadou nebo nehodnoceným bodem, opravu či montáž bez výsledku — vidí výzvu „Vyberte výsledek.“ a v historii vrat nepřibude žádný záznam.
- Servisák A — uloží prohlídku se všemi body v pořádku — vidí v historii výsledek Vyhovuje a u vrat nový termín podle intervalu.
- Servisák A — přidá vrata známému klientovi bez e-mailu a e-mail vyplní, pak přidá vrata novému klientovi stejného jména — vidí e-mail doplněný u prvního a dva samostatné klienty; už vyplněný e-mail se nepřepíše.
- Servisák B — otevře své Termíny a Vrata a zkusí přidat vrata nebo e-mail klientovi účtu A — neuvidí vrata, klienty ani servisy účtu A a nic v nich nezmění.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._