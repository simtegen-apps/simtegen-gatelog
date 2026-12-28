# Specifikace — build 43

Z testu ceníku zmizí pevná částka, takže změna ceny už nezdrží stavbu. Oprava barvy čeká na vaše rozhodnutí: web/produkt.css v této větvi nemá modrou #2b5bd7, ale pořád oranžovou #a84300. E-mail s připomínkou tedy dnes barvě aplikace odpovídá a přepnutím na modrou by se od ní odlišil. Navrhuji změnit barvu e-mailu jen tehdy, když bude při stavbě modrá i v web/produkt.css, jinak ji nechat být.

## Placená hodnota (proč přijde druhý nákup)
Platí se dál za evidenci vrat, historii servisů a hlídání ročních prohlídek s připomínkami klientům; záznamů a termínů přibývá s každým klientem, proto firma předplatné obnovuje. Tato údržba na placené hodnotě nic nemění.

## Design (obrazovky, navigace, stavy)
Návrhový systém v4 zůstává. Obrazovky, navigace, texty ani vzhled aplikace se nemění.

BARVA PRODUKTU
- V web/produkt.css je teď oranžová #a84300 (v tmavém režimu #f08a4b). Stejnou má web/manifest.webmanifest a web/offline.html. Modrá #2b5bd7 není v žádném souboru této větve.
- SPEC.md uvede barvu, která při stavbě v web/produkt.css opravdu je.

E-MAIL S PŘIPOMÍNKOU
- Tlačítko v něm není. Barva vyplňuje jen tečku vedle názvu firmy v záhlaví.
- Text i odkaz na odhlášení jsou téměř černé (#141414) na bílé a na barvě nezávisí.
- Modrá by čitelností vyhověla. Kontrast s bílou je 5,9:1 (oranžová má 6,1:1) a na papíře #f6f4ef 5,3:1. Požadavek je aspoň 4,5:1, takže by obstálo i případné budoucí tlačítko s bílým textem.

OBRAZOVKY (všechny beze změny)
- Úvod s přihlášením, přehled: cena z web/cenik.json, hlavní akce „Poslat přihlašovací odkaz“.
- Termíny, přehled: hlavní akce „Odeslat připomínky“.
- Vrata s detailem a Účet, přehledy.
- Navigace: Termíny, Vrata, Účet. Rozložení na tabletu a notebooku i prázdný, načítací a chybový stav zůstávají.

## Plán
1. OVĚŘENÍ BARVY. Na začátku stavby, po srovnání větve s aktuální main, přečíst první :root v web/produkt.css.
   - Je tam #2b5bd7: v functions/api/pripominky.js změnit konstantu BARVA z #a84300 na #2b5bd7. Nic jiného v souboru neměnit.
   - Je tam #a84300: functions/api/pripominky.js neměnit a při předání stavby to napsat.
   - Rozhodne-li majitel při schválení jinak, platí jeho slovo (viz Rizika).
   - web/produkt.css neměnit v žádném případě, změnil by se vzhled aplikace.

2. TEST CENÍKU (uat/scenare.json), scénář „Nepřihlášený návštěvník má na úvodu cenu ze schválené položky ceníku …“:
   - Nový název: „Nepřihlášený návštěvník má na úvodu cenu ze schválené položky ceníku za firmu a měsíc (anglicky per company per month), ne prázdnou položku mesic“.
   - V kroku GET /cenik.json z pole obsahuje odebrat kontrolu částky. Zůstane "doporuceni", za firmu a měsíc, per company per month.
   - Krok GET / nechat beze změny.

3. OSTATNÍ SCÉNÁŘE. Prošel jsem celý uat/scenare.json: cena předplatného v Kč, EUR ani USD jinde není. Scénář o kartě předplatného v Účtu kontroluje jen data-cena="doporuceni". Po úpravě hledání částek z web/cenik.json v souboru zopakovat, nesmí najít nic.

4. DOKUMENTACE.
   - SPEC.md přepsat na tuto stavbu, bez částek předplatného. Barvu uvést podle kroku 1.
   - Číslo buildu v nadpisu SPEC.md a README.md nastavit podle aktuální stavby a zkontrolovat, že text nemluví o jiném.
   - play/co_je_noveho.txt, když se barva nemění: „Drobná údržba. Ovládání, vaše data, termíny i připomínky zůstávají stejné.“
   - Když se barva e-mailu mění podle web/produkt.css, přidat: „E-maily s připomínkou servisu mají stejnou barvu jako aplikace.“

5. KONTROLY. Spustit kontrola_manifestu.py, kontrola_jazyku.py, bezpecnostni_kontrola.py, vykresli_aplikaci.py v režimu kontroly a uat_kontrola.py. V rozdílu proti main smí být jen soubory ze seznamu a případné změny, které do šablonových souborů vnese sama stavba.

DATOVÝ MODEL: beze změny. Žádná nová tabulka, pole, migrace ani retence. Nepřibývá zpracování údajů ani příjemce, takže se nemění manifest, zásady ani podmínky.

## Soubory
- uat/scenare.json (částka pryč z názvu scénáře i z kontroly GET /cenik.json; spouští ho uat_kontrola.py v CI)
- functions/api/pripominky.js (jen konstanta BARVA, a jen když je modrá v web/produkt.css nebo o ní rozhodne majitel)
- SPEC.md (popis této stavby a skutečná barva produktu)
- README.md (číslo buildu)
- play/co_je_noveho.txt (co se změnilo pro zákazníka)

## Rizika
K ROZHODNUTÍ MAJITELE: jakou barvu má mít e-mail s připomínkou?
- Schválením beze změny platí doporučení: e-mail má stejnou barvu jako web/produkt.css. Je-li tam při stavbě pořád oranžová, zůstane oranžový i e-mail a SPEC.md.
- „E-mail modrý i tak“: změní se jeden řádek. Aplikace a přihlašovací e-mail ale zůstanou oranžové a SPEC.md to tak popíše.
- „Modrá má být celá aplikace“: to je samostatné zadání. Mění vzhled aplikace, ikony, offline stránku i grafiku v obchodě, a to toto zadání vylučuje.

CO NEVÍM: viděl jsem jen soubory této větve, ne ostatní větve ani běžící web. Modrá může čekat v nesloučené větvi, proto se barva ověřuje znovu na začátku stavby.

DALŠÍ RIZIKA
- Barva v připomínce je zapsaná napevno, ostatní e-maily ji čtou z web/produkt.css. Při každé příští změně barvy se proto může znovu rozejít. Trvalá oprava je malá, ale přesahuje zadání, proto ji jen navrhuji na příště.
- Test po úpravě nepozná chybnou nebo chybějící částku v ceníku, jen položku a jednotku. To je záměr zadání; částky v web/cenik.json píše SimteGen.
- Barvu e-mailu automatický test neověří, protože ve vývojovém režimu e-mail neodchází.

## Jak ověřit
NA TELEFONU (náhled stavby)
1. Otevřete úvod bez přihlášení. Musí tam být cena s jednotkou „za firmu a měsíc“ a pole pro e-mail s tlačítkem „Poslat přihlašovací odkaz“, stejně jako dřív.
2. Klepněte na „Vyzkoušet ukázku“ a projděte Termíny, Vrata a Účet. Vzhled i barva jsou stejné jako před stavbou.
3. V Termínech klepněte na „Odeslat připomínky“ a odešlete. Číslo klesne na nulu. Z ukázky žádný e-mail neodejde.

V SOUBORECH
4. V uat/scenare.json vyhledejte částky z web/cenik.json. Nesmí se najít žádná.
5. Barva v SPEC.md je stejná jako ve web/produkt.css. Konstanta BARVA v functions/api/pripominky.js také, pokud jste nerozhodli o modrém e-mailu při oranžové aplikaci.
6. Kontrola uat_kontrola.py v CI je zelená.

JEN KDYŽ SE BARVA E-MAILU ZMĚNÍ (po nasazení, z náhledu e-maily nechodí)
7. Ve vlastním účtu založte klienta se svým e-mailem a vrata s posledním servisem před více než rokem a pošlete připomínku. V e-mailu musí být tečka u názvu firmy modrá a text i odkaz na odhlášení tmavé na bílé. Tlačítko v e-mailu není.

## Akceptační scénáře (CI je spustí proti API)
- Nepřihlášený návštěvník — otevře úvod — vidí cenu z položky ceníku doporuceni a přihlašovací formulář, ne prázdnou položku mesic.
- Nepřihlášený návštěvník — načte ceník /cenik.json — najde položku doporuceni s jednotkou „za firmu a měsíc“ a anglicky „per company per month“; test nekontroluje žádnou částku.
- Servisák A — pošle připomínku a zkusí ji pro týž termín poslat znovu — vidí, že odešla jen jednou.
- Servisák A s vraty k připomenutí — odešle všechny připomínky z Termínů — odejdou za tolik vrat, kolik ukazovalo číslo, a to pak klesne na nulu.
- Servisák B — otevře své Termíny a vrata — neuvidí vrata, klienty ani servisy účtu A a cizí vrata nezmění.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._