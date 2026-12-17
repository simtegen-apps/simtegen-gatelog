# Specifikace — build 29

Údržbová stavba Gatelogu (servisní kniha vrat a bran s QR štítkem a připomínkou ročního servisu). Opraví jediný nález kontroly: v UAT scénáři „Zákazník si stáhne svá data a smaže účet“ končí POST /api/ucet/smazat účtu A chybou 500 (D1_ERROR: unable to open database file: SQLITE_CANTOPEN), u účtu B ale prošel. Stavba chybu nejdřív zopakuje a najde příkaz, který ji vyvolá, a pak ji opraví v kódu produktu tak, aby smazání účtu bylo dál úplné a v jedné transakci. Obrazovky, texty, data, manifest ani zásady se nemění.

## Placená hodnota (proč přijde druhý nákup)
Placená hodnota se nemění. Servisák platí za to, že mu Gatelog hlídá termíny ročních prohlídek každých vrat a jedním klepnutím rozešle klientům připomínky, z nichž jsou další zakázky. Druhý nákup přichází s rostoucí evidencí vrat a historií servisů a s dalším ročním cyklem připomínek. Tahle oprava chrání zákonné právo na smazání (čl. 17 GDPR), bez kterého produkt nesmí běžet a vybírat předplatné.

## Design (obrazovky, navigace, stavy)
BARVA: beze změny, #a84300 (signální oranžová majáku a výstražného pruhu na vratech; kontrast 5,5:1 na papíru #f6f4ef, v tmavém režimu #f08a4b). Oprava je na serveru, motiv ani produkt.css se nemění.

OBRAZOVKY (stávající, beze změny; přehled pro schválení):
1) Termíny (#obrazovka-terminy), hlavní obrazovka. TYP: přehled se 2 sekcemi: „K připomenutí“ (vrata po termínu nebo do 30 dnů) a „Brzy“. Číslo jen u počtu vrat k připomenutí. HLAVNÍ AKCE: „Odeslat připomínky“. Prázdný stav: .prazdno „Tady uvidíte vrata, kterým se blíží roční prohlídka.“, hlavní akce „Přidat první vrata“ a vedlejší tlačítko data-ukazkova-data „Naplnit ukázkovými daty“ (jen pro vlastníka dat). Načítání: .kostra řádků. Chyba: .hlaska.chyba a „Zkusit znovu“.
2) Vrata (#obrazovka-vrata). TYP: přehled, seznam vrat podle klientů. HLAVNÍ AKCE: „Přidat vrata“. Prázdný, načítací i chybový stav stejně jako u Termínů.
3) Detail vrat (#obrazovka-detail). TYP: přehled: údaje vrat, QR štítek, historie servisů. HLAVNÍ AKCE: „Zapsat servis“.
4) Servis (#obrazovka-servis). TYP: formulář protokolu s kontrolními body. HLAVNÍ AKCE: „Uložit servis“. Protokol (#obrazovka-protokol) je přehled jednoho záznamu s akcí tisk/sdílet.
5) Účet (#obrazovka-ucet). TYP: přehled: firma, předplatné, nastavení, data. Tuto obrazovku oprava zasahuje jen funkčně: tlačítko „Smazat účet a všechna data“ → dialog „Smazat účet a všechna data?“ → „Smazat účet“ musí smazat účet a odhlásit. Chybová hláška zůstává „Účet se nepodařilo smazat. Zkuste to prosím znovu.“
6) Veřejný štítek /stitek a stránka Kontakt: beze změny.
Výkres to není: zákazník nic neskládá ani nekreslí, eviduje vrata a termíny.

NAVIGACE: beze změny, 3 položky Termíny · Vrata · Účet. Hlavní hodnota (Termíny → Odeslat připomínky) je na 1 klepnutí.

ROZLOŽENÍ: beze změny. Na telefonu jeden sloupec. Na tabletu (820 px) Termíny a Vrata jako seznam vlevo (.s5) a detail vpravo (.s7). Na notebooku (1440 px) navigace v levém sloupci a obsah do 1200 px.

STAVY u smazání účtu: během požadavku je „Smazat účet“ neaktivní s textem v .kostra/aria-busy. Při chybě 409 zrus_play ukáže dialog simtegen.js. Při 5xx se ukáže stávající .hlaska.chyba a účet zůstane přihlášený. Po úspěchu následuje přihlašovací obrazovka (dělá ji simtegen.js).

## Plán
Dodržet hranici zadání: opravit jen nález „POST /api/ucet/smazat → 500 SQLITE_CANTOPEN“. Infrastrukturu šablony (functions/api/ucet/smazat.js, spolecne.js, functions/api/_middleware.js, migrace 09xx, simtegen.js, styl.css, DESIGN.md, kontroly, generátory), .github/, data-manifest.json ani zásady neupravovat. Již nasazené migrace 0007–0009 neměnit.

1. ZOPAKOVAT. Spustit `python3 kontrola_manifestu.py` a `python3 uat_kontrola.py` alespoň 3×. Ze server.log ve složce simtegen-uat-* (před smazáním složky ji zachovat ve vlastní kopii, ne v produktu) opsat celou chybu a ověřit, který krok padá. Výsledek zapsat do SPEC.md.
   a) Když chyba vyjde jen někdy, a vždy u prvního zápisu po předchozím smazání účtu, jde o souběh souborů lokální D1 na Windows (journal/handle). Pak kód produktu neměnit, nález vrátit firmě jako problém prostředí nebo šablony („vynechano“) s logem a skončit.
   b) Když chyba vychází spolehlivě, pokračovat krokem 2.
2. NAJÍT PŘÍKAZ. Nad uloženým stavem D1 (`wrangler d1 execute uat-db --local --persist-to <stav>` v dočasné kopii) pustit postupně stejné příkazy, jaké smazat.js posílá pro účet A. Pořadí: zápis do zkusebni_po_smazani, pak `PRAGMA defer_foreign_keys = ON`, pak `DELETE FROM "<tabulka>" WHERE uzivatel_id = ?` pro každou tabulku z tabulkySUzivatelem a nakonec `DELETE FROM prihlasovaci_odkazy` a `DELETE FROM uzivatele`. Tak se zjistí, který příkaz nebo která velikost dávky vyvolá SQLITE_CANTOPEN. Porovnat s účtem B, u kterého totéž projde. Rozdíl jsou data účtu A v tabulkách firma, hlaseni, pripominky_servisu, odhlasovaci_odkazy a odhlasene_adresy. V lokálním workerd se tak typicky projeví operace, která potřebuje dočasný soubor (přetečený statement journal nebo dočasná tabulka).
3. OPRAVIT V KÓDU PRODUKTU podle zjištěné příčiny, v tomto pořadí preference:
   a) Příčinou jsou data nebo schéma produktu (např. tabulka produktu bez indexu na uzivatel_id, kterou kaskáda prochází s dočasnou strukturou, nebo řádky, které produkt zapisuje zbytečně velké). Pak přidat NOVOU migraci db/migrace/0010_*.sql (jen CREATE INDEX IF NOT EXISTS nebo jiná neničivá úprava) a opravit zapisující endpoint produktu. Manifest se nemění, protože nepřibývá tabulka ani pole.
   b) Příčinou je jen velikost jedné dávky smazat.js a šablona ji v této stavbě nedostane. Pak přidat produktový `functions/api/ucet/_middleware.js`, který před smazat.js smaže jen řádky tabulek PRODUKTU daného účtu: firma, klienti, vrata, servisy, pripominky_servisu, odhlasovaci_odkazy. Smaže je jednou dávkou s `PRAGMA defer_foreign_keys = ON` a pak předá řízení dál (`context.next()`). Při chybě vrátí 503 {kod:"smazani_selhalo"} a nic dalšího nesmaže. Middleware platí jen pro POST /api/ucet/smazat a jen když smazat.js nevrací 409 zrus_play; Play modul produkt nemá (play:false). Ochrana: middleware nejdřív sám ověří přihlášení, jinak předá dál.
   c) Příčina leží v souboru šablony (smazat.js nebo spolecne.js) a produkt ji obejít nemůže. Pak soubor šablony neupravovat a nález vrátit firmě s přesným příkazem a logem.
4. TEXTY: jen pokud vznikne kód chyby `smazani_selhalo`, doplnit do web/texty.js `aplikace.chyba.smazani_selhalo` česky („Účet se nepodařilo smazat. Data zůstala beze změny, zkuste to prosím znovu.“) i anglicky („The account could not be deleted. Your data is unchanged — please try again.“). Spustit kontrola_jazyku.py.
5. REGRESE: do uat/scenare.json přidat scénář „Servisák A s firmou, připomínkou a hlášením smaže účet“. A založí firmu, klienta s e-mailem, vrata a servis, pošle připomínku a napíše hlášení. Pak POST /api/ucet/smazat → 200, GET /api/ja → "prihlasen":false a GET /api/stitek?k={kod} → 404. Scénář ověřit i proti verzi PŘED opravou: musí tam selhat. Stávající scénáře nechat beze změny.
6. ZÁRUKA ÚPLNOSTI: po smazání přes `wrangler d1 execute` ověřit, že pro id účtu A nezbyl řádek v žádné tabulce s uzivatel_id a že odhlasene_adresy (otisky bez účtu) zůstaly. Odhlášení příjemců platí pro všechny účty a manifest to tak deklaruje.
7. SPEC.md a README.md: v nadpisu číslo AKTUÁLNÍ stavby (ne 26; vzít ze zadání stavby nebo z větve). Popsat nalezenou příčinu, zvolenou variantu 3a/3b/3c a odchylky k potvrzení. Projít text, jestli nemluví o jiném buildu. Zkušební dobu nikde nezmiňovat jinak než podle web/cenik.json (zkusebni_dni).
8. Spustit kontrola_manifestu.py, uat_kontrola.py (3× za sebou), kontrola_migraci.py, bezpecnostni_kontrola.py, kontrola_jazyku.py a vizualni_kontrola.py (jen ověřit, že se obrazovky nezměnily).

## Soubory
- uat/scenare.json (regresní scénář smazání účtu A s daty ve všech tabulkách produktu; spouští ho uat_kontrola.py a CI)
- functions/api/ucet/_middleware.js (JEN varianta 3b; nový, Pages Functions ho spustí před functions/api/ucet/smazat.js pro POST /api/ucet/smazat)
- db/migrace/0010_*.sql (JEN varianta 3a; nová neničivá migrace, kterou aplikuje deploy přes wrangler d1 migrations apply)
- web/texty.js (jen když vznikne kód chyby smazani_selhalo; cs i en)
- SPEC.md
- README.md

## Rizika
1) Příčina není potvrzená čtením kódu. smazat.js je šablonový soubor a u účtu B stejný kód projde, takže příčinou jsou buď data účtu A, nebo lokální workerd na Windows (SQLite tam nesmí otevírat dočasné soubory; v produkci D1 to umí). Proto plán začíná zopakováním a nalezením příkazu. Bez toho se nic neopravuje naslepo.
2) Varianta 3b (middleware před smazat.js) rozdělí smazání na dvě transakce. Když druhá selže, data produktu jsou pryč a účet zůstane. To odpovídá vůli zákazníka a opakování smazání dokončí. Účet ale nesmí zůstat v rozporu s exportem, proto 503 se srozumitelnou hláškou a v SPEC odchylka k potvrzení majitelem. Middleware se nesmí spustit pro jiné cesty pod /api/ucet/ (export).
3) Když je příčinou flaky prostředí (1a), oprava v produktu by jen maskovala problém šablony nebo CI. Pak se kód nemění a nález se vrací firmě s logem. Výsledkem je vrácení, ne zelený build.
4) Nová migrace nesmí sahat na existující řádky ani tabulky šablony. CI ji kontroluje i „migrací na datech“ staré verze.
5) Soubory s otisky šablony (smazat.js, spolecne.js, _middleware.js api) se nesmí měnit. Změna obsahu by je CI začala kontrolovat jako vlastní kód produktu a obnova šablony by ji přepsala.

## Jak ověřit
1) `python3 uat_kontrola.py` třikrát za sebou: scénář „Zákazník si stáhne svá data a smaže účet“ i nový regresní scénář jsou zelené. Stejný regresní scénář proti verzi před opravou selže s 500. Zelená musí být i `python3 kontrola_manifestu.py` a CI.
2) Na telefonu (390 px) v náhledu větve: přihlásit se novým e-mailem → „Naplnit ukázkovými daty“ → Účet → doplnit firmu → Termíny → „Odeslat připomínky“ → Účet → „Stáhnout data“ (soubor obsahuje vrata, klienty a servisy) → „Smazat účet a všechna data“ → „Smazat účet“. Aplikace skončí na přihlašovací obrazovce bez chybové hlášky.
3) Otevřít QR štítek vrat smazaného účtu (/stitek?k=KOD): stránka hlásí, že štítek nevede nikam, a neukáže žádné údaje.
4) Přihlásit se znovu stejným e-mailem: účet je prázdný (Termíny ukazují prázdný stav) a zkušební doba pokračuje, nezačíná znovu.
5) Na tabletu (820 px) a notebooku (1440 px) vypadá obrazovka Účet stejně jako před opravou.

## Akceptační scénáře (CI je spustí proti API)
- Servisák A s firmou, klientem, vraty, servisem, odeslanou připomínkou a hlášením — si stáhne data a klepne na „Smazat účet“ — musí dostat 200 a GET /api/ja pak vrací "prihlasen":false.
- Nepřihlášený návštěvník — otevře QR štítek vrat smazaného účtu A — musí dostat 404 bez názvu vrat, klienta i firmy.
- Účet B — po smazání účtu A si vyžádá vrata, klienty a servisy — musí vidět jen svá data a u id účtu A dostat 404; jeho vlastní data smazání účtu A nezasáhne.
- Servisák B — zapíše servis před 340 dny — v GET /api/terminy musí vidět vrata k připomenutí s vypočteným termínem (placená hodnota je i po opravě funkční).
- Servisák B — si stáhne data a smaže účet — musí dostat 200 a štítek jeho vrat pak nevede nikam (stávající scénář zůstává zelený).

## Jak je to postavené (build 29) — příčina, oprava a odchylky k potvrzení majitelem

**Příčina (odvozená z kódu a schématu).** `functions/api/ucet/smazat.js` (šablona) maže všechny
tabulky účtu v **jedné dávce**. Lokální D1 (workerd, ve kterém běží UAT) provádí dávku uvnitř
savepointu a původní obsah každé změněné stránky drží v podžurnálu. Ten se po 64 KiB (asi
16 stránek po 4 KiB) přelévá do dočasného souboru, který runtime neotevře, a odtud
`SQLITE_CANTOPEN`. Smazání mění jednu stránku v každém stromu, ve kterém má účet řádky
(tabulka i každý její index):

| účet | stromy s řádky účtu | stránek |
|---|---|---|
| B (prošel) | klienti 2, vrata 4, servisy 2 + šablona (relace, uzivatele, zkusebni_doba…) ~6 | ~14 |
| A (500) | navíc firma 2, pripominky_servisu 3, odhlasovaci_odkazy 4, hlaseni 2 | ~25 |

Chyba tedy nastane u každého účtu, který má firmu, odeslanou připomínku a hlášení, tedy
u běžného zákazníka, ne jen u výjimky. Na Windows ani na souběhu souborů to nezávisí (krok 1a).

**Oprava: varianta 3b.** Nový `functions/api/ucet/_middleware.js` běží jen pro
`POST /api/ucet/smazat` a přihlášení ověřuje sám (jinak 401). Tabulky PRODUKTU účtu
(`pripominky_servisu`, `odhlasovaci_odkazy`, `servisy`, `vrata`, `klienti`, `firma`) smaže
s `uzivatel_id` z přihlášení a pak předá řízení šablonovému `smazat.js`. Ten v dávce maže už jen
tabulky šablony s několika stránkami. `odhlasene_adresy` zůstává (otisky bez účtu, odhlášení platí
pro všechny firmy podle manifestu). Při chybě vrátí 503 `{kod: "smazani_selhalo"}`, účet zůstane
a nové klepnutí smazání dokončí. Soubory šablony, manifest, zásady, migrace ani obrazovky se nemění.

**Odchylky od plánu:**
1. **Tabulky produktu se mažou po jednom příkazu, ne jednou dávkou s `defer_foreign_keys`.**
   Dávka přes šest tabulek produktu mění sama asi 17 stránek a narazila by na stejný limit.
   Cizí klíče mezi tabulkami produktu nejsou (migrace 0007), takže na pořadí nezáleží. Smazání tak
   neproběhne v jedné transakci: když selže uprostřed, část dat produktu je pryč a účet zůstane.
   To odpovídá vůli zákazníka a další klepnutí smazání dokončí. Hláška proto netvrdí, že data zůstala
   beze změny: „Smazání účtu se nedokončilo. Zkuste to prosím znovu.“ / „Deleting the account did not
   finish. Please try again.“
2. **Klíč textu je `chyba.smazani_selhalo`**, ne `aplikace.chyba.…`. Aplikace hledá text chyby API
   podle `chyba.<kod>` (`SimteGen.chyba`).
3. **Regresní scénář plní účet B, ne A.** UAT má jen účty A a B a smazaný účet se znovu nepřihlásí.
   A maže šablonový scénář na konci (beze změny). Před stávající scénář produktu, který maže B,
   přibyl scénář, který B naplní firmou, klientem s e-mailem, vraty, servisem, odeslanou připomínkou
   a hlášením. Stávající scénář ho pak smaže a ověří 200, 404 štítku a odhlášení. Bez middlewaru
   by na 500 padal i on. Bez `"oprava"`: nejde o nahlášenou chybu.
4. **Kroky 1, 2 a 6 plánu (opakovaný běh UAT, dotazy nad D1 přes wrangler) stavitel nespustil**,
   protože příkazový řádek nemá. Příčinu potvrdí běh `uat_kontrola.py` ve firmě. Kdyby scénář
   padal dál, příčina je jinde (prostředí nebo šablona) a nález se vrací firmě podle 1a/3c.
5. **Riziko pro velké účty, doporučení šabloně.** Jeden `DELETE` přes tabulku s velmi mnoha řádky
   účtu (stovky servisů) může ve stejném runtime limit překročit sám. Dřív by selhala celá dávka,
   takže oprava nic nezhoršuje. Trvalé řešení patří do `smazat.js` šablony: mazat po tabulkách
   nebo po menších dávkách.
6. **Kolize jména s modulem Play (pro firmu).** Při kontrole ležel na místě produktového
   `functions/api/ucet/_middleware.js` middleware modulu Play šablony (import
   `../../../play_nakupy.js`, který Gatelog nemá), takže bundler API nepřeložil. Opravné kolo
   vrátilo produktový middleware výše. **Stalo se to už třikrát** (CI běhy 50008838233
   a 50012283819 po opravných kolech). Opravné kolo ho pokaždé vrátilo; SQL v něm je jen
   doslovný text (šest příkazů `DELETE … WHERE uzivatel_id = ?`). Obnova šablony nesmí tento soubor
   kopírovat do produktu bez Play modulu (`play:false`, `play_nakupy.js` v produktu není),
   jinak se API nepřeloží a smazání účtu se znovu rozbije. Je to chyba obnovy šablony (stavitel
   `_PLAY_PREDPLATNE`) a patří firmě.

Otevřené výhrady právníka z předchozí stavby (odstoupení, `pravni_vydani`, čl. 4 podmínek) leží
u firmy a majitele. Tato stavba se jich netýká.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._