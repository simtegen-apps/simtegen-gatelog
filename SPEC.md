# Specifikace — build 32

Gatelog, hotová servisní kniha vrat a bran s QR štítkem a připomínkami ročního servisu, se stane aplikací pro Android v Google Play (Trusted Web Activity, žádný nativní kód). Aplikace umí přesně totéž co web. Navíc dostane vše, co pravidla Google Play vyžadují: sekci `aplikace` v manifestu (cs + en záznam, 5 snímků), entitu play_nakupy se službou Google Play a cookie `aplikace`, tlačítko „Vyzkoušet ukázku“ bez přihlášení, nákup předplatného přes Google Play místo faktury a vlastní cestu zpět z každé obrazovky i statické stránky. Produktová pojistka mazání účtu uvolní místo `functions/api/ucet/_middleware.js` modulu Play a přesune se do vlastního souboru, který obsluhuje jen POST /api/ucet/smazat.

## Placená hodnota (proč přijde druhý nákup)
Servisák platí předplatné za firmu (199 Kč/měsíc nebo 1 990 Kč/rok podle web/cenik.json, po 30 dnech zdarma) za to, že mu Gatelog hlídá termín prohlídky každých evidovaných vrat a jedním klepnutím pošle klientům připomínku, ze které je další placená zakázka. Druhý nákup přijde, protože evidence vrat a historie servisů s každým klientem roste a roční cyklus připomínek se opakuje. Aplikace z Google Play k tomu přidává cestu k zákazníkům, kteří hledají v obchodě, a placení na jedno klepnutí přímo v telefonu, ze kterého servisák u vrat pracuje.

## Design (obrazovky, navigace, stavy)
BARVA PRODUKTU: beze změny #a84300. Je to signální oranžová majáku a výstražného pruhu na vratech. Kontrast na papíru #f6f4ef je 5,5:1 (≥ 4,5:1), v tmavém režimu #f08a4b. Ikona z piktogramu dostane přechod z této barvy. web/produkt.css se nemění.

TYP PRODUKTU: přehled, ne nástroj. Servisák nic neskládá ani nekreslí, eviduje vrata, termíny a protokoly. Hlavní obrazovka jsou proto Termíny, ne výkres.

OBRAZOVKY (stávající, chování a texty se nemění; nové prvky jsou výslovně označené NOVĚ):
1) Úvod a přihlášení (#obrazovka-prihlaseni). TYP: přehled o 2 sekcích: slib s cenou a 30 dny zdarma z cenik.json a formulář e-mailu. HLAVNÍ AKCE: „Poslat přihlašovací odkaz“. NOVĚ vedlejší `<button type="button" class="tlacitko vedlejsi" data-ukazka>Vyzkoušet ukázku</button>` pod formulářem: dočasný účet na 24 h s daty z play/ukazka.json obsluhuje play.js. Volání POST /api/navsteva {stranka:"uvod"} (data-navsteva) zůstává. Načítání: #obrazovka-nacitani s .kostra. Chyba: text v #prihlaseni-zprava. Prázdný stav tu nenastává. Offline: pruh SimteGen.offline.
2) Termíny (#obrazovka-terminy), hlavní obrazovka po přihlášení. TYP: přehled o 3 sekcích: Po termínu, Tento měsíc, Příští měsíc. Jediné číslo je počet vrat k připomenutí, protože nese rozhodnutí, jestli dnes rozesílat. HLAVNÍ AKCE: „Odeslat připomínky“ (panel se seznamem příjemců; když chybí firma, panel ji nechá vyplnit na místě). Prázdný stav: .prazdno „Tady uvidíte, komu připomenout servis.“ + průvodce (Vyplnit firmu / Přidat vrata / Zapsat servis) + „Naplnit ukázkovými daty“ (data-ukazkova-data). Hotovo bez termínů: #terminy-zadne „Tento ani příští měsíc nemá žádná vrata termín.“ a „Vrata →“. Načítání: .kostra řádků. Chyba: .hlaska.chyba; při offline zůstane poslední obsah a pruh „Zkusit znovu“.
3) Vrata (#obrazovka-vrata). TYP: přehled, jedna sekce: seznam vrat podle klientů s hledáním. HLAVNÍ AKCE: „Přidat vrata“ (panel), vedlejší „Přidat klienta“. Prázdný stav: „Zatím tu nejsou žádná vrata.“ + Přidat vrata + Naplnit ukázkovými daty. Bez výsledku hledání: „Nic neodpovídá hledání.“ Načítání: .kostra. Chyba: .hlaska.chyba.
4) Detail vrat (#obrazovka-detail). TYP: přehled o 3 sekcích: Příští servis, Historie servisů, QR štítek. HLAVNÍ AKCE: „Zapsat servis“. Cesta zpět: odkaz „Vrata“ na telefonu, na tabletu je seznam vlevo. Bez historie: „Zatím žádný servis.“ Načítání: .kostra. Chyba: hláška + „Zpět na vrata“. NOVĚ: „Náhled štítku“ otevře /stitek?k=KOD&z=aplikace a stránka štítku pak ukáže odkaz „Zpět do aplikace“ na index.html#vrata/ID.
5) Zápis servisu (#obrazovka-servis). TYP: formulář protokolu s 8 kontrolními body, rozepsaný koncept zůstává v zařízení (sg-koncept:servis). HLAVNÍ AKCE: „Uložit servis“. Zpět: „Zpět na vrata“. Chyba: #servis-chyba. Offline: koncept se neztratí.
6) Protokol (#obrazovka-protokol). TYP: přehled jednoho servisu k tisku. HLAVNÍ AKCE: „Vytisknout protokol“ (tisk nebo PDF přes dialog Androidu). Zpět: „Zpět na vrata“. Načítání: .kostra. Chyba: .hlaska.chyba.
7) Účet (#obrazovka-ucet). TYP: přehled o 3 sekcích: Firma, Předplatné, Nastavení a data. HLAVNÍ AKCE: předplatné. V aplikaci z Google Play ji kreslí play.js do `<div data-predplatne-play>` (nákup, podmínky, automatické obnovení, zrušení). Karta `[data-objednavka]` s fakturou se v aplikaci neukáže (styl.css + play.js). Mimo tuto kartu nesmí nikde (Účet, nápověda, kontakt, štítek, texty.js mimo objednavka.*) být zmínka o faktuře, převodu nebo jiném placení na webu. Ostatní akce jsou beze změny (Uložit údaje firmy, Stáhnout moje data, Odhlásit se, Smazat účet a všechna data). Chyba: #ucet-zprava. Při mazání se zapnutým předplatným v Google Play ukáže dialog zrus_play simtegen.js.
8) Panely Odeslat připomínky / Přidat vrata / Klient: každý má „Zrušit“ (data-zavrit), a tím i vlastní cestu zpět.
9) Statické stránky otevírané z aplikace: Nápověda a zásady už „Zpět do aplikace“ mají. NOVĚ kontakt.html dostane `<a class="zpet" href="index.html#ucet">Zpět do aplikace</a>` a stitek.html totéž, jen když přišel parametr z=aplikace (veřejný štítek naskenovaný klientem zůstane beze změny).
Pravidlo TWA: aplikace běží bez adresního řádku, takže žádná obrazovka nesmí spoléhat na tlačítko Zpět prohlížeče ani systému.

NAVIGACE: beze změny, 3 položky Termíny · Vrata · Účet. Na telefonu je to spodní lišta, na tabletu a notebooku levý sloupec. Hlavní hodnota je 1 klepnutí od otevření (Termíny → Odeslat připomínky). Protokol vrat jsou 3 klepnutí (Vrata → vrata → Protokol posledního servisu).

ROZLOŽENÍ: Telefon (360–390 px) má jeden sloupec, číslo a „Odeslat připomínky“ jsou nahoře v toku stránky (ne lepené dole pod menu) a v sekcích Termínů jsou seznamy. Tablet (820 px): Termíny mají vlevo .s8 tabulky tří sekcí a vpravo .s4 číslo, hlavní akci a deník odeslaných připomínek. Vrata a Detail jsou master-detail, seznam vlevo .s5 a detail vpravo .s7 bez přechodu obrazovky. Servis má dva sloupce (údaje a body | závady a výsledek). Účet má dva sloupce. Notebook (1440 px) má navigaci v levém sloupci a obsah do 1200 px ve stejné mřížce jako tablet. Nikde to není roztažený telefon.

ZÁZNAM V OBCHODĚ:
- Piktogram (play/piktogram.svg) zůstává: sekční vrata s lamelami a čárou podlahy, všechno do 14 od středu. V `<g class="detail">` nechat jediný doplněk z oboru, QR štítek na vratech (rect 15,16 4×4); čáru majáku nahoře odebrat.
- Snímky jdou v pořadí práce: Termíny (tablet) → připomínky → detail vrat (tablet) → zápis servisu → protokol.
- Grafika nese hlavní větu „Termíny servisu vrat hlídá za vás“ / „Gate inspections tracked, clients reminded“.

## Plán
0) HRANICE: jen modul Google Play. Chování, data, texty a obrazovky webu se nemění. Na .github/, functions/api/_middleware.js, migrace 09xx ani na soubory šablony a generátorů (simtegen.js, styl.css, smazat.js, spolecne.js, play.js, ukazka.js, ukazka-uctu.js, play_nakupy.js, functions/api/play.js) se nesahá. Výstupy vykresli_aplikaci.py (manifest.webmanifest, ikony, offline stránka, service worker, .well-known/assetlinks.json, play/zaznam.json, play/BEZPECNOST_DAT.md, web/ukazka.json, odkazy v index.html) nevytvářet ručně, generuje je firma po běhu stavby.

1) UVOLNIT functions/api/ucet/_middleware.js. Soubor smazat; verzi modulu Play doplní stavba, která v tomto produktu bude platná, protože přibude play_nakupy.js. Produktovou pojistku z build 29 přesunout do NOVÉHO souboru functions/api/ucet/smazat/_middleware.js. Pages ho podle cesty spustí pro POST /api/ucet/smazat, a to až po middlewaru modulu v /api/ucet/ (ten předtím ověří předplatné u Googlu). Tvar:
   - `export async function onRequestPost(context)`. Bez `data.uzivatel` jen `return context.next()` (smazat.js odpoví 401), aby byla splněná stráž `!data.uzivatel`.
   - Uložit `request.clone()` a zkusit `return await context.next()`. V normálním případě tak smazání udělá celé šablona v jedné transakci a Play varování 409 zrus_play zůstane nedotčené.
   - Jen když smazat.js vyhodí výjimku (dávka D1 se celá vrátila, SQLITE_CANTOPEN v lokálním workerd), smazat po jednom příkazu tabulky produktu: šest literálních `prepare("DELETE FROM pripominky_servisu WHERE uzivatel_id = ?")`, pak odhlasovaci_odkazy, servisy, vrata, klienti a firma. Interpolaci identifikátorů nepoužít, bezpečnostní kontrola ji tu nedovolí. Pak zavolat importovaný `onRequestPost` z `../smazat.js` s kontextem, jehož request je uložený klon. Tím se znovu projde i kontrola Play, protože výjimka vzniká až za ní.
   - Když selže i to: 503 `{chyba, kod:"smazani_selhalo"}`. Text chyba.smazani_selhalo už je v texty.js česky i anglicky. odhlasene_adresy se nemažou.
   Do komentáře napsat, proč soubor neleží v ucet/_middleware.js (místo modulu Play).
2) data-manifest.json:
   a) Do `ukladame` přidat entitu play_nakupy. Účel: „evidence předplatného koupeného v Google Play“. Pole: odkaz na účet, doklad o nákupu od Googlu (purchase token), produkt, konec zaplaceného období, stav, čas ověření. Retence: do smazání účtu zákazníkem. play_typy ["historie_nakupu"], play_ucely ["funkce","ucet"]. Přidat i `en` (ucel, pole, retence).
   b) Do `sluzby_treti_strany` přidat {"nazev":"Google Play","ucel":"prodej předplatného v aplikaci z Google Play a ověření nákupu (platbu zpracovává Google)","domena":"androidpublisher.googleapis.com"} + ucel_en.
   c) Do `cookies` přidat {"nazev":"aplikace","ucel":"pozná aplikaci z Google Play, aby v ní nebyla nabídka placení mimo Google Play (technická, HttpOnly)","trvani":"1 rok"}.
   d) Zkontrolovat, že každá položka ukladame má play_typy a play_ucely. U odhlasene_adresy zůstává [] (otisk). play_volitelne mají hlaseni, objednavky a odstoupeni.
   e) Nová sekce `aplikace` (kontakt_email je v manifestu nahoře, nepřidávat):
      balicek "cz.simtegen.gatelog"; nazev "Gatelog – servisní kniha vrat" (29); kratky_nazev "Gatelog"; popis "Servisní kniha vrat a bran: termíny prohlídek, připomínky klientům, QR štítek" (77); otisky []; kategorie "BUSINESS"; hlavni_veta "Termíny servisu vrat hlídá za vás".
      dlouhy_popis (cs, ~1 200 znaků, jen pravda z produktu): Gatelog je servisní kniha vrat a bran pro techniky a malé firmy, které montují a servisují garážová vrata, vjezdové brány, závory a pohony. • Vrata evidujete podle klientů: druh, adresa, výrobce a model pohonu, výrobní číslo, rok montáže a interval prohlídek. • Servis zapíšete přímo u vrat s kontrolními body, popisem závad a výsledkem; protokol vytisknete nebo uložíte jako PDF. • Aplikace hlídá termín příští prohlídky každých vrat a v Termínech ukáže, co je po termínu, tento a příští měsíc. • Jedním klepnutím pošle klientům e-mailovou připomínku servisu podepsanou vaší firmou, s odkazem na odhlášení. • Ke každým vratům vytisknete QR štítek: kdo ho naskenuje, uvidí servisní historii a kontakt na vaši firmu, nikdy údaje klienta. Pro koho: živnostníci a firmy do pár lidí, které servisují vrata u domácností, SVJ a firem. Jak se platí: prvních {zkusebni_dni z cenik.json} dní zdarma, pak předplatné za firmu (měsíční nebo roční) přes Google Play. Data jsou uložená v EU, kdykoli si je stáhnete nebo smažete účet. Česky i anglicky. Servisní záznam nenahrazuje revizi podle předpisů.
      snimky:
       1 {obrazovka:"obrazovka-terminy", stitek:"Termíny", titulek:"Víte, komu připomenout servis", tablet:true}
       2 {obrazovka:"obrazovka-terminy", stitek:"Připomínky", titulek:"Připomínka klientům jedním klepnutím", kliky:[".jen-telefon > [data-odeslat-pripominky]"]}
       3 {obrazovka:"obrazovka-detail", stitek:"Historie vrat", titulek:"Servisní historie a QR štítek", kliky:["a[data-sekce=\"vrata\"]", "#vrata-seznam a[href^=\"#vrata/\"]"], tablet:true}
       4 {obrazovka:"obrazovka-servis", stitek:"Zápis servisu", titulek:"Protokol s kontrolními body u vrat", kliky:["a[data-sekce=\"vrata\"]", "#vrata-seznam a[href^=\"#vrata/\"]", "#detail-zapsat"]}
       5 {obrazovka:"obrazovka-protokol", stitek:"Protokol", titulek:"Protokol k tisku pro klienta", kliky:["a[data-sekce=\"vrata\"]", "#vrata-seznam a[href^=\"#vrata/\"]", "#detail-protokol"]}
      en: nazev "Gatelog: Gate Service Log"; popis "Gate & door service log: inspection dates, client reminders, QR labels"; hlavni_veta "Gate inspections tracked, clients reminded"; dlouhy_popis = stejný obsah rodilou angličtinou pro lidi z oboru (gate & garage door technicians, sectional doors, sliding gates, barriers, operators; 30-day free trial; per-company subscription via Google Play; data stored in the EU; not a statutory inspection certificate); snimky [{"Due dates","See who's due for a service"}, {"Reminders","Remind clients in one tap"}, {"Gate history","Service history and QR label"}, {"Service log","Checklist report at the gate"}, {"Report","A printable report for clients"}].
   Počty znaků (≤30/≤12/≤80/80–4000/12–60, stitek ≤24, titulek 8–40) ověřit skriptem před commitem.
3) `python3 vykresli_zasady.py`: přegenerovat zásady, podmínky, DPA, záznam a postup při incidentu. pravni_vydani ručně neměnit. Když kontrola chce nové vydání zásad kvůli novému zpracovateli (Google), zapsat to do SPEC jako odchylku pro firmu.
4) web/index.html: na #obrazovka-prihlaseni pod tlačítko „Poslat přihlašovací odkaz“ přidat `<button type="button" class="tlacitko vedlejsi" data-ukazka data-t="ukazka.vyzkouset">Vyzkoušet ukázku</button>`. Přihlašovací formulář, data-navsteva, data-predplatne-play a data-objednavka zůstávají tam, kde jsou. web/texty.js: klíče `ukazka.vyzkouset` („Vyzkoušet ukázku“ / „Try the demo“) a `zpet.aplikace` („Zpět do aplikace“ / „Back to the app“), obojí cs i en.
5) CESTA ZPĚT: kontakt.html dostane `<a class="zpet" href="index.html#ucet" data-t="zpet.aplikace">`. V detailu vrat se odkaz „Náhled štítku“ (aplikace.js, kde se plní #detail-nahled) doplní o `&z=aplikace`. stitek.html dostane skrytý `<a class="zpet" id="stitek-zpet" hidden>` a stitek.js ho při z=aplikace odkryje s href index.html#vrata. Projít všechny .obrazovka a panely ve všech 5 šířkách a ověřit, že každá má viditelný odkaz Zpět, Zrušit nebo navigaci.
6) PRAVIDLA GOOGLE PLAY: grep celého web/ a napoveda.json na faktur|převod|invoice|transfer|IČO mimo [data-objednavka] a mimo klíče objednavka.* v texty.js. Nic takového nesmí být vidět v aplikaci. Texty predplatne.aktivni/zkusebni/vyprselo nesmí odkazovat na objednávku fakturou. Cena na úvodu zůstává (smí se).
7) play/piktogram.svg: z g.detail odebrat `<line x1="10" y1="3" x2="14" y2="3"/>` a nechat jen QR štítek. play/ukazka.json beze změny: plní Termíny (po termínu, tento i příští měsíc), Vrata, Detail, Servis i Protokol. Jen zakládá přes POST /api/vrata a /api/servisy, nemění firmu a používá jen @example.cz. play/co_je_noveho.txt přepsat (≤500 znaků): „Gatelog je nově aplikace pro Android v Google Play. Umí totéž co dosud: evidenci vrat, zápis servisu s protokolem, termíny prohlídek, připomínky klientům jedním klepnutím a QR štítek. Přihlásíte se stejným e-mailem a uvidíte svá data. Předplatné zaplatíte přímo v aplikaci přes Google Play. Bez přihlášení si můžete vyzkoušet ukázku.“
8) uat/scenare.json: stávající scénáře nechat. Přidat akceptační scénáře z „akceptace“, které ještě nepokrývají (ukázková data A v Termínech, izolace B od ukázkových dat A). Scénář smazání účtu B s daty ve všech tabulkách musí projít s novým umístěním middlewaru.
9) napoveda.json: jedno nové téma „Aplikace pro Android“ (stejný účet a data jako na webu, předplatné v aplikaci přes Google Play, ukázka bez přihlášení) cs i en, bez zmínky o jiném placení. Pak `python3 vykresli_napovedu.py`.
10) SPEC.md a README.md: číslo stavby převzít z commitu firmy „build N: specifikace ke schvaleni“ této stavby (ne 29). Popsat přesun middlewaru (README: řádek „Smazání účtu“ → functions/api/ucet/smazat/_middleware.js) a modul aplikace. Zkušební dobu uvádět jen podle web/cenik.json (30). Projít text, jestli nemluví o jiném buildu.
11) Spustit kontrola_manifestu.py, kontrola_jazyku.py, bezpecnostni_kontrola.py, kontrola_migraci.py, uat_kontrola.py (3×), vizualni_kontrola.py a webkit_kontrola.py. Pak předat firmě ke spuštění vykresli_aplikaci.py.

## Soubory
- functions/api/ucet/_middleware.js (SMAZAT — místo patří modulu Play, jeho verzi doplní stavba)
- functions/api/ucet/smazat/_middleware.js (NOVÝ — Pages Functions ho spustí pro POST /api/ucet/smazat po middlewaru /api/ucet/ a před smazat.js; záložní mazání tabulek produktu po jednom)
- data-manifest.json (sekce aplikace + en, entita play_nakupy, služba Google Play, cookie aplikace)
- web/zasady.html, web/podminky.html, web/privacy.html, web/terms.html, web/zpracovatelska-smlouva.html, ZAZNAM_O_ZPRACOVANI.md, POSTUP_PRI_INCIDENTU.md (jen přegenerováním vykresli_zasady.py)
- web/index.html (tlačítko data-ukazka na přihlášení)
- web/texty.js (ukazka.vyzkouset, zpet.aplikace — cs i en)
- web/aplikace.js (odkaz Náhled štítku s &z=aplikace)
- web/kontakt.html (odkaz Zpět do aplikace)
- web/stitek.html + web/stitek.js (Zpět do aplikace jen při z=aplikace)
- play/piktogram.svg (jediný detail: QR štítek)
- play/co_je_noveho.txt
- napoveda.json + web/napoveda.html (přes vykresli_napovedu.py)
- uat/scenare.json (akceptační scénáře; spouští uat_kontrola.py a CI)
- SPEC.md
- README.md

## Rizika
1) Mazání účtu: middleware v podadresáři functions/api/ucet/smazat/ se podle routování Pages (match routePath bez end) spouští i pro samotné /api/ucet/smazat a řadí se za middleware /api/ucet/. Pokud by to lokální wrangler neudělal, ukáže to scénář smazání účtu B s daty (500). Pak zůstává smazání čistě na šabloně a nález se vrací firmě: trvalé řešení patří do smazat.js šablony (mazat po tabulkách). Záložní cesta volá onRequestPost ze smazat.js znovu s klonem požadavku. To je bezpečné, protože dávka D1 je transakce (při chybě se nic nesmazalo) a kontrola Play 409 proběhne znovu. Záloha se nikdy nespustí před rozhodnutím šablony, takže nehrozí smazání dat produktu, když účet kvůli předplatnému v Play zůstává.
2) Zásady: nový zpracovatel (Google) a nová cookie mění obsah zásad. Generátor nebo kontrola může chtít nové pravni_vydani s oznámením zákazníkům. Ručně se to nepíše, rozhoduje firma a majitel; ve SPEC jako odchylka.
3) Pravidla Google Play: jakýkoli text o faktuře mimo [data-objednavka] (např. hláška po objednávce, nápověda, e-mailová upomínka otevřená v aplikaci) znamená stažení z obchodu. Proto grep v kroku 6 a vizuální kontrola v aplikačním režimu (html[data-aplikace]).
4) Ceny v Google Play nastavuje majitel v Play Console. Dlouhý popis proto neuvádí částky, jen „měsíční nebo roční předplatné za firmu“ a zkušební dobu z cenik.json.
5) Ukázkový účet: připomínky z ukázky nesmí odejít. pripominky.js je blokuje pro .invalid účty i @example.cz adresy (BEZ_ODESLANI); ověřit, že play.js zakládá účet s .invalid e-mailem.
6) Tisk protokolu a štítku v TWA běží přes tiskový dialog Chrome v Androidu. Na starších WebView může chybět „Uložit jako PDF“, proto ověřit na skutečném telefonu.
7) Snímek 2 kliká na `.jen-telefon > [data-odeslat-pripominky]`, protože tlačítko je na stránce dvakrát (telefon/široké). Kdyby vydání fotilo i tablet, klik by mířil na skryté tlačítko; proto snímek 2 nemá tablet.
8) Zadání je údržba od kódu SimteGenu, ne od majitele. Složka uvádí play:false a žádný důvod pro aplikaci. Placená hodnota se tím nemění, přibývá jen kanál a placení v Play. Kdyby majitel aplikaci nechtěl, nic z webu se tím nerozbije.

## Jak ověřit
1) Firma spustí vykresli_aplikaci.py a CI (kontrola_manifestu, jazyky, bezpečnost, UAT 3×, vizuální kontrola) je zelené.
2) Na telefonu v náhledu větve otevřít úvod: je tam „Poslat přihlašovací odkaz“ (černé) a pod ním „Vyzkoušet ukázku“ (vedlejší). Klepnout na „Vyzkoušet ukázku“ → Termíny ukážou vrata po termínu (SVJ Lipová 12, Garáž 1) → „Odeslat připomínky“ otevře panel a nic neodejde ven.
3) Přihlásit se novým e-mailem → Termíny ukážou prázdný stav s průvodcem a „Naplnit ukázkovými daty“ → po naplnění Vrata → první vrata → „Zapsat servis“ → „Uložit servis“ → „Protokol posledního servisu“ → „Vytisknout protokol“ otevře tiskový dialog. Na každé obrazovce je vidět odkaz zpět nebo navigace.
4) V detailu „Náhled štítku“ → štítek má nahoře „Zpět do aplikace“ a vrátí do detailu. Účet → „Kontakt a nahlášení obsahu“ → „Zpět do aplikace“ vrátí do Účtu. Naskenovaný štítek bez z=aplikace odkaz zpět nemá.
5) Simulovat aplikaci (cookie aplikace / html.sg-v-aplikaci): v Účtu není karta „Objednat předplatné“ ani slovo faktura; v kartě Předplatné je blok Google Play. Ve webovém prohlížeči je objednávka fakturou dál (po 7. dni před koncem zkušební doby).
6) Účet → „Smazat účet a všechna data“ → „Smazat účet“ u účtu s firmou, vraty, servisem a odeslanou připomínkou skončí na přihlášení bez chyby a QR štítek jeho vrat hlásí, že nevede nikam.
7) Tablet (820 px): Termíny mají tabulky vlevo a číslo s akcí vpravo, Vrata a Detail jsou seznam vlevo a detail vpravo. Notebook (1440 px): menu vlevo, obsah do 1200 px.
8) Po vydání na interní kanál nainstalovat z Play, ověřit, že aplikace běží bez adresního řádku (assetlinks s otiskem doplněným majitelem) a že nákup předplatného jde přes Google Play.

## Akceptační scénáře (CI je spustí proti API)
- Servisák A — nahraje ukázková data (kroky play/ukazka.json přes POST /api/vrata a /api/servisy) a otevře GET /api/terminy — musí vidět „Garáž 1“ klienta „SVJ Lipová 12“ s vypočteným termínem po termínu.
- Servisák A — zapíše servis vrat před 340 dny s ročním intervalem — v GET /api/terminy musí vidět ta vrata k připomenutí s termínem do 30 dnů.
- Účet B — po nahrání ukázkových dat účtem A si vyžádá GET /api/vrata a GET /api/terminy — nesmí vidět „SVJ Lipová 12“ ani „Garáž 1“ a u id vrat účtu A dostane 404.
- Servisák B s firmou, klientem s e-mailem, vraty, servisem, odeslanou připomínkou a hlášením — pošle POST /api/ucet/smazat — musí dostat 200 a GET /api/ja pak vrací "prihlasen":false.
- Nepřihlášený návštěvník — otevře GET /api/stitek?k={kód vrat smazaného účtu B} — musí dostat 404 bez názvu vrat, klienta i firmy.
- Nepřihlášený návštěvník — zavolá GET /api/vrata a POST /api/pripominky — musí dostat 401 a žádná data.

## Jak je to postavené (build 32) — odchylky k potvrzení majitelem

Hotové podle plánu: sekce `aplikace` (cs + `en`, 5 snímků, BUSINESS), entita `play_nakupy`, služba
Google Play (s `ucel_en`), cookie `aplikace`, tlačítko „Vyzkoušet ukázku“ (`data-ukazka`) pod
přihlášením, „Zpět do aplikace“ v Kontaktu a v náhledu štítku (`?z=aplikace`), piktogram s jediným
detailem (QR štítek), nové téma nápovědy „Aplikace pro Android“ (cs i en), co je nového a akceptační
scénáře v `uat/scenare.json`. Zkušební doba všude 30 dní (web/cenik.json). Zásady, nápovědu
a soubory aplikace vygeneruje firma (`vykresli_zasady.py`, `vykresli_napovedu.py`, `vykresli_aplikaci.py`).

**Odchylky od plánu:**
1. **`functions/api/ucet/_middleware.js` stavitel nemazal.** Při stavbě už na tom místě ležel
   middleware modulu Play (ověření předplatného u Googlu) a `play_nakupy.js` v produktu je, takže se
   API přeloží. Produktová pojistka je jen v novém `functions/api/ucet/smazat/_middleware.js`.
2. **Pojistka maže tabulky produktu PŘED šablonou, ne až po její chybě.** Plán chtěl nejdřív zavolat
   `smazat.js` a při výjimce ho zavolat znovu importem. Bezpečnostní kontrola ale produktu import
   `functions/api/ucet/smazat.js` nedovolí (soubor šablony se surovou databází a trasa)
   a `context.next()` v Pages podruhé handler nespustí. Middleware proto šest tabulek produktu
   (`pripominky_servisu`, `odhlasovaci_odkazy`, `servisy`, `vrata`, `klienti`, `firma`) smaže po jednom
   příkazu a pak předá šabloně. Aby nic nezmizelo u účtu, který šablona odmítne smazat kvůli
   předplatnému v Google Play (409 `zrus_play`), přeskočí mazání, když účet má jakýkoli záznam
   v `play_nakupy` a v těle chybí potvrzení `{"play":"vim"}`. Pak maže celou dávkou šablona jako dřív.
   Při chybě vrací 503 `smazani_selhalo` („Smazání účtu se nedokončilo. Zkuste to prosím znovu.“).
3. **Scénář, který naplní účet B daty ve všech tabulkách produktu, chyběl** (po obnově šablony v souboru
   nebyl). Je zpět před scénářem smazání účtu B, aby akceptační scénář 4 opravdu mazal plný účet.
4. **Náhled štítku vede zpět na seznam Vrata** (`index.html#vrata`), ne do detailu těch vrat. Stránka
   štítku id vrat nezná, jen kód štítku.
5. **Kontakt má „Zpět do aplikace“ vždy**, i když ho otevře návštěvník z veřejného štítku. Odkaz ho
   pak zavede na úvodní stránku Gatelogu.

## Persony 20. 12. 2026 — co bylo v produktu a co v šabloně nebo prostředí

- Odkaz po přihlášení v náhledu se teď jmenuje „Přihlásit se (v náhledu odkaz neposíláme e-mailem)“
  místo „Vývojový režim — …“, který persony braly jako obcházení ověření (`web/texty.js`, cs i en).
- „Příliš mnoho pokusů. Zkuste to prosím za hodinu.“ je limit přihlášení šablony (10 za hodinu
  z adresy, 3 na schránku; `functions/api/_middleware.js`). Opakované běhy person z jedné adresy ho
  vyčerpají. Je to věc prostředí person, ne produktu.
- Odstavec s 29 slovy („Odkaz z e-mailu vás přihlásí do účtu…“) je stránka potvrzení přihlášení
  v `ochrana.js` šablony. Obnova šablony ho přepíše, proto ho stavitel nezkracuje. Je to podnět pro šablonu.
- „Vyzkoušet ukázku“ obsluhují `play.js` a `functions/api/ukazka.js` šablony a ukázková data prošla
  UAT (`play/ukazka.json` plní Po termínu, Tento i Příští měsíc). Ukázka má limit šablony 30 za hodinu
  z adresy a 60 celkem. Pokud persony narazily na „Ukázek je teď moc najednou“, příčina je stejná
  jako u přihlášení.

## Výhrady právníka k zásadám 2.7 a podmínkám 2.7 — předáno firmě a majiteli (stavitel opravit nemůže)

**Vyřešeno (majitel 20. 12. 2026).** Šablona má nové znění: Google Play platí od zveřejnění podle
advokáta 18. 12. 2026 (zásady 2.8, podmínky 2.8, smlouva 2.7). Položky Play v `data-manifest.json`
jsou vrácené doslova podle modulu Play. `play_nakupy` nemá „(purchase token)“ ani `en`, retence je
„do smazání účtu zákazníkem“. Služba Google Play nemá `ucel_en` a cookie `aplikace` se nemění. Právní texty
přegeneruje firma (`python3 vykresli_zasady.py`). Text níže je historie předchozích kol.

**Výhrady právníka z 20. 12. 2026** (Google mezi zpracovateli, anglické „only“, platnost části Play)
popisují stránky vygenerované starší šablonou. Šablona v repu (zásady 2.9, smlouva 2.7) už dělá to,
co právník chce:
- Google Play vyřadí ze zpracovatelů (`_NE_V_DPA`). V zásadách ho uvede jako samostatného správce
  a příjemce údajů o nákupu, česky i anglicky stejně a bez „only“. Odstavec vyjmenuje doklad o nákupu,
  stav, vrácení platby i chargeback a důvod zrušení jako souhrnný počet. Věta o sídle v USA jmenuje
  výjimky.
- Část `play` platí od zveřejnění (`_PLAY_BEZ_LHUTY`, advokát 18. 12. 2026, majitel 20. 12. 2026).
Manifest se proto nemění: `ucel_en` u Google Play podle pokynu majitele záměrně chybí, anglický text
dává šablona. Stačí přegenerovat (`python3 vykresli_zasady.py`) a přerazítkovat vydání.

Obě výhrady jsou oprávněné: generátor bere text o Google Play (příjemce Google, `play_nakupy`, prosba
o hodnocení v zásadách, čl. 3 podmínek) jako změnu „mimo části“. Proto ji neoznamuje a podmínky ji
pustí v platnost hned s odstoupením. Oprava ale leží mimo kód produktu:
- `pravni_vydani` (verze, `od`, `casti`, `od_zverejneni`, `oznameno`) razítkuje SimteGen.
  CI porovnává `casti` s tím, co spočítá generátor, takže ruční úprava build shodí.
- Části a jejich shrnutí (`_CASTI`, `VERZE_DOKUMENTU`) a výjimky ze lhůty (`_BEZ_LHUTY`) jsou
  v `vykresli_zasady.py` šablony. Stavba ho při každé obnově přepíše.
- Volba u podmínek (jen nákupy po zveřejnění, nebo 30 dní od oznámení) patří podle právníka majiteli
  nebo advokátovi.

**Stav po třetím vrácení (18. 12. 2026, beze změny v kódu, záměrně):** výhrady přišly potřetí
ve stejném znění a generátor ani razítko se zase nezměnily. Smyčka staviteli nepomůže. Potřebuje
rozhodnutí majitele nebo advokáta k návrhu níže a jeho vložení do šablony (SimteGen).
Stav po druhém vrácení: výhrady přišly podruhé ve stejném znění.
Generátor ani razítko se mezitím nezměnily (`vykresli_zasady.py` stále nemá část `play` a v `_BEZ_LHUTY`
jsou jen zásady 2.6 a podmínky 2.5). Produkt má jedinou páku: entitu `play_nakupy` v manifestu.
Kdyby ji stavitel odebral, zmizí text o Google Play ze zásad i podmínek. Kód modulu by ale nákupy
v aplikaci zpracovával dál bez jakékoli informace, což je horší vada. Navíc by neprošel
`vykresli_aplikaci.py` („chybí entita play_nakupy“). Další opravné kolo stavitele tedy výsledek
nezmění, dokud nerozhodne firma nebo majitel.

**Hotový návrh pro šablonu (SimteGen, ke schválení advokátem):**
1. Do `_CASTI` přidat část `play`.
   - Zásady: řádky tabulky `play_nakupy` a příjemce „Google Play“, česky i anglicky.
   - Podmínky: odstavec „Předplatné v aplikaci z Google Play“ (`_play_predplatne`, `_play_predplatne_en`).
2. Nový věcný řádek **zásady 2.8** se shrnutím části `play`.
   - cs: „Zásady nově popisují předplatné z aplikace v Google Play: ověřujeme nákup u Google
     (příjemce Google Ireland), evidujeme ho do smazání účtu a jednou se zeptáme na hodnocení; platí hned.“
   - en: „The policy now covers subscriptions bought in the Google Play app: we verify the purchase
     with Google (recipient Google Ireland), keep a record until the account is deleted and ask once
     for a rating; it applies right away.“
   - Do `_BEZ_LHUTY` dát `("zasady", "2.8")` se stejným zdůvodněním jako 2.6 (zásady zákazníka
     nezavazují, popisují zpracování, které už běží).
3. Nový věcný řádek **podmínky 2.8** se shrnutím části `play`. Doporučuji první variantu právníka:
   úprava platí jen pro nákupy uzavřené po zveřejnění. Na konec odstavce `_play_predplatne` přidat větu:
   - cs: „Tato úprava se vztahuje na předplatné koupené v Google Play od zveřejnění této verze podmínek.“
   - en: „This applies to subscriptions bought in Google Play from the publication of this version of the terms.“

   S touto větou nemění nic na smlouvách, které už běží. Fakticky žádný nákup v Google Play
   starší než zveřejnění ani být nemůže, protože aplikace v obchodě ještě není. Pak může jít
   do `_BEZ_LHUTY` s rozhodnutím majitele. Jinak platí 30 dní od oznámení.
4. Přerazítkovat Gatelog (do `casti` zásad i podmínek přibude `play`) a rozeslat oznámení.

**Do té doby (majitel):** aplikaci z Google Play nepouštět dál než na interní testovací kanál.
Nákup v Google Play ani předání údajů Googlu tak u zákazníků nenastane dřív, než budou nové
texty platné. Kód produktu Google nevolá, dokud v aplikaci z obchodu nikdo nenakoupí
(`play.js` běží jen v aplikaci).

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._