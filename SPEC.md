# Specifikace — build 43

Dvě drobné opravy hotového Gatelogu. E-mail s připomínkou servisu má modrou #2b5bd7, stejnou jako aplikace, místo staré oranžové. Z testu ceníku zmizela pevná částka, takže změna ceny už nezdrží stavbu. Ceny, manifest, právní texty, tabulky ani vzhled aplikace se nemění.

## Placená hodnota (proč přijde druhý nákup)
Platí se dál za evidenci vrat, historii servisů a hlídání ročních prohlídek s připomínkami klientům; záznamů a termínů přibývá s každým klientem, proto firma předplatné obnovuje. Tato údržba na placené hodnotě nic nemění.

## Design (obrazovky, navigace, stavy)
Návrhový systém v4, barvy a rozložení obrazovek zůstávají.

BARVA PRODUKTU
- Modrá #2b5bd7, v tmavém režimu #7fa2ff. Určuje ji majitel a je zapsaná ve web/produkt.css; stejnou mají web/manifest.webmanifest a web/offline.html.
- Při schvalování specifikace byla ve větvi ještě oranžová #a84300. Na začátku stavby, po srovnání s main, už tam byla modrá. Podle schváleného plánu se proto změnila i barva e-mailu.

E-MAIL S PŘIPOMÍNKOU
- Tlačítko v něm není. Barva vyplňuje jen tečku vedle názvu firmy v záhlaví.
- Text i odkaz na odhlášení jsou téměř černé (#141414) na bílé a na barvě nezávisí.
- Kontrast modré s bílou je 5,9:1 a na papíře #f6f4ef 5,3:1. Požadavek je aspoň 4,5:1, takže by obstálo i případné budoucí tlačítko s bílým textem.

OBRAZOVKY (beze změny až na panel připomínky, viz Doplněno po nezávislé recenzi)
- Úvod s přihlášením, přehled: cena z web/cenik.json, hlavní akce „Poslat přihlašovací odkaz“.
- Termíny, přehled: hlavní akce „Odeslat připomínky“.
- Vrata s detailem a Účet, přehledy.
- Navigace: Termíny, Vrata, Účet. Rozložení na tabletu a notebooku i prázdný, načítací a chybový stav zůstávají.

## Plán
1. BARVA E-MAILU (functions/api/pripominky.js): konstanta BARVA je #2b5bd7 podle web/produkt.css.
2. TEST CENÍKU (uat/scenare.json): částka je pryč z názvu scénáře o ceně na úvodu i z kontroly GET /cenik.json. Dál se kontroluje položka doporuceni a jednotka „za firmu a měsíc“ a „per company per month“.
3. OSTATNÍ SCÉNÁŘE: cena předplatného v Kč, EUR ani USD v nich není.
4. DOKUMENTACE: SPEC.md, číslo buildu v README.md a play/co_je_noveho.txt.
5. KONTROLY: kontrola_manifestu.py, kontrola_jazyku.py, bezpecnostni_kontrola.py, vykresli_aplikaci.py v režimu kontroly a uat_kontrola.py spouští firma po stavbě.

DATOVÝ MODEL: beze změny. Žádná nová tabulka, pole, migrace ani retence. Nepřibývá zpracování údajů ani příjemce, takže se nemění manifest, zásady ani podmínky.

## Doplněno po nezávislé recenzi
Modeloví zákazníci nedokončili odeslání připomínky na ukázkových datech: panel po nich chtěl název a telefon firmy, které neměli.
- Kde se akce spouští: Vrata → Garáž 1 → „Odeslat připomínku“, potvrzení „Odeslat 1 připomínku“. Všem najednou v Termínech „Odeslat připomínky“.
- Mají-li všichni příjemci vymyšlenou adresu (např. @example.cz), panel firmu nechce a napíše „Ukázková data: připomínka se jen zapíše, e-mail neodejde.“ Platí to v každém účtu a do údajů firmy se nic neuloží.
- Je-li mezi příjemci skutečná adresa, název a telefon firmy jsou povinné jako dosud. Hlídá to i server.
- Druhé odeslání pro stejný termín: „Odeslat připomínku“ v detailu ukáže, kdy připomínka odešla, a tlačítko k odeslání v panelu není.
- Na telefonu se při otevřeném panelu skryje spodní menu, které panel zakrýval. Po zavření se vrátí. Na tabletu a notebooku zůstává.

## Soubory
- functions/api/pripominky.js (konstanta BARVA; firma povinná jen u skutečných adres)
- gatelog.js, functions/api/terminy.js, functions/api/vrata/[id].js (rozpoznání vymyšlené adresy a údaj bez_odeslani pro panel)
- web/aplikace.js, web/texty.js (panel připomínky, skrytí menu na telefonu, jedna věta česky a anglicky)
- napoveda.json (věta o ukázkových klientech; web/napoveda.html z ní vykreslí vykresli_napovedu.py)
- uat/scenare.json (částka pryč z názvu scénáře i z kontroly GET /cenik.json, nový scénář o připomínce bez firmy; spouští ho uat_kontrola.py v CI)
- SPEC.md (popis této stavby)
- README.md (číslo buildu)
- play/co_je_noveho.txt (co se změnilo pro zákazníka)

## Rizika
- Barva v připomínce je zapsaná napevno, ostatní e-maily ji čtou z web/produkt.css. Při každé příští změně barvy se proto může znovu rozejít. Trvalá oprava je malá, ale přesahuje zadání, proto ji jen navrhuji na příště.
- Test nepozná chybnou nebo chybějící částku v ceníku, jen položku a jednotku. To je záměr zadání; částky v web/cenik.json píše SimteGen.
- Barvu e-mailu automatický test neověří, protože ve vývojovém režimu e-mail neodchází.

## Jak ověřit
NA TELEFONU (náhled stavby)
1. Otevřete úvod bez přihlášení. Musí tam být cena s jednotkou „za firmu a měsíc“ a pole pro e-mail s tlačítkem „Poslat přihlašovací odkaz“, stejně jako dřív.
2. Klepněte na „Vyzkoušet ukázku“ a projděte Termíny, Vrata a Účet. Vzhled i barva jsou stejné jako před stavbou.
3. V Termínech klepněte na „Odeslat připomínky“ a odešlete. Číslo klesne na nulu. Z ukázky žádný e-mail neodejde.
   Totéž pro jednoho klienta (v nové ukázce): Vrata → Garáž 1 → „Odeslat připomínku“ → „Odeslat 1 připomínku“. Panel firmu nechce. Klepněte na „Odeslat připomínku“ znovu: panel napíše, že už odešla jednou.

V SOUBORECH
4. V uat/scenare.json vyhledejte částky z web/cenik.json. Nesmí se najít žádná.
5. Barva v SPEC.md, konstanta BARVA v functions/api/pripominky.js a světlá barva ve web/produkt.css jsou stejné: #2b5bd7.
6. Kontrola uat_kontrola.py v CI je zelená.

PO NASAZENÍ (z náhledu e-maily nechodí)
7. Ve vlastním účtu založte klienta se svým e-mailem a vrata s posledním servisem před více než rokem a pošlete připomínku. V e-mailu musí být tečka u názvu firmy modrá a text i odkaz na odhlášení tmavé na bílé. Tlačítko v e-mailu není.

## Akceptační scénáře (CI je spustí proti API)
- Nepřihlášený návštěvník — otevře úvod — vidí cenu z položky ceníku doporuceni a přihlašovací formulář, ne prázdnou položku mesic.
- Nepřihlášený návštěvník — načte ceník /cenik.json — najde položku doporuceni s jednotkou „za firmu a měsíc“ a anglicky „per company per month“; test nekontroluje žádnou částku.
- Servisák A — pošle připomínku a zkusí ji pro týž termín poslat znovu — vidí, že odešla jen jednou.
- Servisák A s vraty k připomenutí — odešle všechny připomínky z Termínů — odejdou za tolik vrat, kolik ukazovalo číslo, a to pak klesne na nulu.
- Servisák B — otevře své Termíny a vrata — neuvidí vrata, klienty ani servisy účtu A a cizí vrata nezmění.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._
