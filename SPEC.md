# Specifikace — build 22

Gatelog v1.0 (build 1) je webová servisní kniha pro drobného servisáka vrat a bran. Eviduje klienty, jejich vrata a servisy. Každý servis se zapíše jako krátký protokol s kontrolními body, ze kterého aplikace sama spočítá termín příští prohlídky. Na obrazovce Termíny servisák vidí, komu tento měsíc vyprší servis, a jedním klepnutím pošle klientům e-mailové připomínky. Na každá vrata dostane QR štítek: kdo ho naskenuje, uvidí datum poslední a příští prohlídky a telefon právě tohoto servisu. Demo jde předvést za pár dní, protože účty, platby, export a smazání dat, jazyky i ukázková data už umí šablona.

## Placená hodnota (proč přijde druhý nákup)
Servisák platí za to, že mu aplikace každý měsíc ukáže, kterým klientům vyprší roční prohlídka, a jedním klepnutím jim pošle připomínku. Každá připomínka může přinést zakázku za 1–3 tis. Kč, takže předplatné 149 Kč měsíčně zaplatí jediný zachráněný servis. Druhý nákup přijde proto, že evidence vrat a historie servisů s každým klientem roste, termíny se každý rok opakují a QR štítky nalepené na vratech ukazují data o servisu jen s aktivním předplatným (bez něj už jen kontakt firmy).

## Design (obrazovky, navigace, stavy)
BARVA PRODUKTU: #a84300, signální oranžová podle výstražného majáku a pruhů na vratech a branách. Na papíře #f6f4ef má kontrast 5,5:1 (≥ 4,5:1). Použije se jen jako ukazatel: čtvereček u názvu, aktivní položka menu, „Dnes“, značka „po termínu“ a rámeček QR štítku. Nikdy jako plocha pod textem ani na hlavním tlačítku. Pneuservis má rumělku, oranžová majáku je od ní odstínem i tématem jinde.

PROČ ŽÁDNÝ NÁSTROJ: servisák nic neskládá, jen zapisuje kontrolu stávajících vrat. Výkres vrat by byl ozdoba bez informace, kterou DESIGN.md zakazuje. Všechny obrazovky jsou proto typu přehled nebo formulář a hodnota je v termínech a historii.

NAVIGACE (3 položky, ikony ze sady): Termíny (ikona kalendar, výchozí), Vrata (seznam), Účet (ucet). Nahlásit chybu je v menu a na telefonu v hlavičce. Spodní menu se ukáže až po přihlášení.
Počet klepnutí k hlavní hodnotě:
- odeslat připomínky: Termíny → „Odeslat připomínky“ = 1 klepnutí, 2 s potvrzením počtu v panelu;
- zapsat servis: Vrata → vrata → „Zapsat servis“ = 3;
- vytisknout štítek: Vrata → vrata → „Vytisknout štítek“ = 3.

OBRAZOVKY:

1) ÚVOD (nepřihlášený), typ přehled.
- Obsah: nadpis „Servisní kniha vrat a bran“, jedna věta pod ním, náhled QR štítku na vratech (inline SVG), tři přednosti po jednom řádku (Termíny prohlídek hlídá za vás / Připomínka klientům jedním klepnutím / QR štítek vede klienta zpět k vám), jedna cena z cenik.json (data-cena), zkušební doba jednou větou a přihlašovací formulář.
- Hlavní akce: „Poslat přihlašovací odkaz“. Formulář zůstává na úvodu kvůli utm z propagace.
- Měření: při načtení POST /api/navsteva {stranka:"uvod"}.
- Patička jedním řádkem.
- Tablet/notebook: .dva-sloupce, vlevo text a štítek, vpravo přihlášení.
- Stavy: načítání = kostra; chyba = věta podle kódu (sg.chyba.*); úspěch = „Odkaz najdete v e-mailu.“

2) TERMÍNY (hlavní obrazovka po přihlášení), typ přehled. Jediný účel: komu teď připomenout servis.
- Velké číslo (.cislo-obri) = počet vrat k připomenutí (po termínu + tento měsíc). Nese informaci, ne ozdoba.
- Sekce:
  a) Po termínu (značka v barvě produktu);
  b) Tento měsíc;
  c) Příští měsíc.
- Řádek sekce: klient · označení vrat · datum termínu přes SimteGen.datum · stav („připomenuto 3. 11.“ / „bez e-mailu – zavolat“ s tel: odkazem). Každá sekce ukazuje nejvýš 5 řádků a „Vše →“.
- Hlavní akce: „Odeslat připomínky“. Otevře SimteGen.panel se seznamem klientů a počtem e-mailů; tlačítko v panelu je „Odeslat 4 připomínky“ přes SimteGen.pocet.
- Tablet: .mrizka, vlevo .s8 tabulka (.tabulka-obal: Klient, Vrata, Termín, Stav), vpravo .s4 velké číslo, hlavní akce a deník posledních odeslaných připomínek (.denik).
- Notebook: totéž, obsah do 1200 px.
- Prázdný stav nového účtu: .prazdno + průvodce data-pruvodce se 3 kroky:
  1. „Vyplňte název firmy a telefon“ / Vyplnit;
  2. „Přidejte první vrata“ / Přidat;
  3. „Zapište první servis“ / Zapsat.
  Pod průvodcem button.tlacitko.vedlejsi[data-ukazkova-data] „Naplnit ukázkovými daty“. Hotové kroky se odvozují z GET /api/terminy (pole pruvodce).
- Prázdný stav s daty, ale bez termínů: „Tento ani příští měsíc nemá žádná vrata termín.“ + vedlejší „Vrata →“.
- Načítání: kostra čísla a tří řádků.
- Chyba: .hlaska.chyba „Termíny se nepodařilo načíst — zkontrolujte připojení a zkuste to znovu.“ Při offline nechá poslední obrazovku a zavolá SimteGen.offline(obnov).
- Úspěch: toast „Odesláno: 4 připomínky“. Řádky dostanou „připomenuto dnes“.

3) VRATA (seznam), typ přehled.
- Pole hledání (klient, adresa, označení, výrobce pohonu) a seznam seskupený podle klienta.
- Řádek: označení (např. „Garáž 2“), druh, pohon v .rozmer mono, vpravo příští servis.
- Klepnutí na hlavičku klienta otevře panel klienta (jméno/firma/SVJ, e-mail, telefon, „Posílat připomínky e-mailem“, jazyk připomínky cs/en).
- Hlavní akce: „Přidat vrata“ (v .lista-dole na telefonu).
- Tablet a notebook: master-detail. Vlevo .s5 seznam, vpravo .s7 detail vybraných vrat (obrazovka 4 bez přechodu). Telefon otevírá detail jako samostatnou obrazovku se .zpet.
- Prázdný: „Zatím tu nejsou žádná vrata.“ + Přidat vrata + ukázková data.
- Hledání bez výsledku: „Nic neodpovídá hledání.“
- Načítání: kostra 5 řádků.
- Chyba: hláška s radou.
- Smazání vrat: hned a toast SimteGen.vratitelne „Vrata smazána · Vrátit“.

4) DETAIL VRAT, typ přehled.
- Nadpis: označení vrat. Pod ním jeden řádek: klient · adresa.
- Sekce:
  a) Příští servis: datum, interval 6/12 měsíců, poslední výsledek;
  b) Historie servisů: .denik — datum mono, druh, výsledek; klepnutí otevře panel protokolu s „Vytisknout protokol“ (data-tisk="#protokol") pro klienta;
  c) Štítek: QR v SVG (fill currentColor), kód v .kod, vedlejší „Vytisknout štítek“ (data-tisk="#stitek").
- Hlavní akce: „Zapsat servis“.
- Úpravy vrat: druh (sekční, výklopná, rolovací, křídlová brána, posuvná brána, závora, průmyslová), výrobce a model pohonu, výrobní číslo, rok montáže, interval. Vše v „Více“ → panel s formulářem.
- Stavy:
  - prázdná historie: „Zatím žádný servis.“ + Zapsat servis;
  - načítání: kostra;
  - chyba / cizí nebo smazané id: „Tato vrata v evidenci nejsou.“ + odkaz Vrata.

5) ZÁPIS SERVISU, formulář-protokol (data-formular data-koncept="servis", servisák ho vyplňuje u vrat v terénu).
- Datum (dnes), druh (prohlídka / oprava / montáž), technik.
- Kontrolní body podle oboru jako .volba (V pořádku / Závada / Nehodnoceno):
  1. mechanika (pružiny, lanka, závěsy, kladky);
  2. vedení a kolejnice;
  3. pohon a koncové polohy;
  4. síla zavírání a reverzace na překážku;
  5. fotobuňky a bezpečnostní lišty;
  6. nouzové odblokování;
  7. výstražné prvky;
  8. ovládání.
- Popis závad, výsledek: Vyhovuje / S výhradou / Nevyhovuje. Výsledek se předvyplní z bodů, technik ho může změnit.
- Hlavní akce: „Uložit servis“. Po uložení toast „Servis uložen · příští prohlídka 12. 11. 2027“ a návrat na detail s vedlejší akcí „Vytisknout protokol“.
- Telefon: jeden sloupec, hlavní akce v .lista-dole.
- Tablet a notebook: .dva-sloupce, vlevo kontrolní body, vpravo závady, výsledek a Uložit.
- Stavy:
  - prázdný = nový formulář s předvyplněným datem;
  - koncept se obnoví po návratu (výpadek signálu u vrat);
  - chyba u pole (SimteGen.formular);
  - chyba sítě: „Servis se nepodařilo uložit — rozepsaný zůstává, zkuste to znovu.“

6) ÚČET, typ přehled.
- Sekce:
  a) Firma: název, telefon, e-mail pro odpovědi klientů. Ukazuje se na štítku a v připomínce; uložení je vedlejší tlačítko.
  b) Předplatné a objednávka ze šablony (data-objednavka). Hlavní černé tlačítko je jen „Objednávka zavazující k platbě“.
  c) Ostatní: řádek <div data-prepinac-jazyka>, Napište nám (schránka), Doporučit kolegovi (data-doporucit="ucet"), Stáhnout moje data, Odhlásit, Smazat účet.
- Patička s právními odkazy.
- Tablet a notebook: .dva-sloupce, vlevo Firma a Předplatné, vpravo zbytek.
- Stavy: načítání = kostra; chyba uložení u pole; úspěch = toast „Údaje firmy uloženy“.
- Pruh zkušebního období kreslí simtegen.js sám.

7) VEŘEJNÝ ŠTÍTEK web/stitek.html?k=KOD (otevře ho QR kamerou kdokoli: klient, správce SVJ, technik), typ přehled bez menu.
- Obsah: Gatelog, označení a druh vrat, poslední servis (datum + výsledek), příští servis (po termínu v barvě produktu), firma.
- Hlavní akce: „Zavolat servis“ (tel:). Vedlejší: „Napsat e-mail“ (mailto:).
- Není zde jméno, adresa ani e-mail klienta.
- Při vypršelém předplatném servisáka jen firma a „Zavolat servis“.
- Nahlásit chybu je v hlavičce. Jazyk se řídí prohlížečem.
- Tablet a notebook: .dva-sloupce, vlevo vrata, vpravo kontakt na firmu. Žádný roztažený telefon.
- Stavy:
  - načítání: kostra;
  - neznámý kód: „Tento štítek v evidenci není. Zavolejte firmě, která vrata servisuje.“;
  - chyba sítě: hláška se „Zkusit znovu“.

TEXTY: vše v texty.js cs+en. Chyby z API se vracejí jako `kod` a ukazují přes SimteGen.t("chyba."+kod). Žádný odstavec pod nadpisy sekcí, nejvýš 50 slov vysvětlování na obrazovku.

## Plán
1. Šablona a jméno: přečíst DESIGN.md, README a kontroly (už hotovo). Do SPEC.md dát nadpis „Gatelog — specifikace v1.0, build 1“ a tutéž zmínku do README. Na konci projít oba soubory, jestli nemluví o jiném buildu. Vypsat odchylky vynucené šablonou k potvrzení majitelem:
   - připomínky posílá servisák tlačítkem, ne automaticky (bez cronu, .github nesmíme);
   - žádné fotky protokolů ve v1.

2. Migrace db/migrace/0007_servisni_kniha.sql (jen CREATE TABLE/INDEX, bez schválení). Časy jsou unixové sekundy.
   - firma(uzivatel_id PK, nazev, telefon, email_odpovedi, zmeneno);
   - klienti(id, uzivatel_id, nazev, email, telefon, posilat_pripominky INTEGER DEFAULT 1, jazyk 'cs'|'en', poznamka, vytvoreno, smazano NULL);
   - vrata(id, uzivatel_id, klient_id, oznaceni, druh, adresa, vyrobce_pohonu, model_pohonu, vyrobni_cislo, rok_montaze, interval_mesicu DEFAULT 12, pristi_servis, stitek_kod UNIQUE, vytvoreno, smazano NULL);
   - servisy(id, uzivatel_id, vrata_id, datum, druh, technik, body TEXT JSON {bod: 'ok'|'zavada'|'nehodnoceno'}, zavady, vysledek 'vyhovuje'|'s_vyhradou'|'nevyhovuje', vytvoreno, smazano NULL);
   - pripominky_servisu(id, uzivatel_id, vrata_id, klient_id, termin, odeslano, kanal 'email');
   - indexy (uzivatel_id, pristi_servis), (stitek_kod).

3. data-manifest.json:
   - produkt „Gatelog“, popis ≤ 160 znaků;
   - obsah_zakaznika_popis(+_en) a subjekty_obsahu(+_en): klienti servisáka — fyzické osoby, SVJ, firmy; jméno, kontakt, adresa vrat, servisní záznamy;
   - ukladame:
     - firma (bez role, retence do smazání účtu);
     - klienti, vrata, servisy, pripominky_servisu s "role": "zpracovatel". Retence: do smazání záznamu nebo účtu zákazníkem; smazané záznamy se trvale odstraní nejpozději po 30 dnech (líné čištění při zápisu téhož účtu);
   - verejna_api: functions/api/stitek.js — „QR štítek na vratech: jen čtení podle náhodného kódu, bez osobních údajů klienta“;
   - sluzby_treti_strany Resend: doplnit účel „připomínka termínu servisu klientům zákazníka, odeslaná na jeho pokyn“;
   - uloziste_v_prohlizeci: koncept-servis (localStorage, nejvýš 30 dní);
   - sekce aplikace (instalovatelná webová appka, bez vydání do Play, play:false): nazev „Gatelog: servisní kniha vrat“, kratky_nazev „Gatelog“, aplikace.en {nazev „Gatelog: Gate Service Log“, popis, dlouhy_popis, hlavni_veta, snimky}, 4 snímky (Termíny, Detail vrat, Zápis servisu, Štítek).
   - Pak spustit vykresli_zasady.py, vykresli_seo.py, vykresli_aplikaci.py a vykresli_napovedu.py. Zásady se nikdy nepíšou ručně.

4. Sdílené pomůcky serveru v gatelog.js v kořeni (mimo functions/):
   - výpočet pristi_servis = datum posledního servisu + interval_mesicu (konec měsíce ošetřen);
   - náhodný stitek_kod: 10 znaků base32 bez záměnných písmen, crypto.getRandomValues;
   - seznam 8 kontrolních bodů;
   - parsování datumu ISO nebo relativního „-330d“ (pro ukázková data);
   - validace s `kod` chyb.

5. API ve functions/api/. Každý endpoint kontroluje uživatele (401), produktové volá vyzadujPredplatne (402). SQL jen prepare().bind() s filtrem uzivatel_id. Cizí id vrací 404. Chyby mají `kod`.
   - firma.js: GET, PUT;
   - klienti/index.js (GET, POST), klienti/[id].js (PUT, DELETE = smazano), klienti/[id]/obnovit.js;
   - vrata/index.js: GET ?hledat=, POST; s klient_id nebo novým klientem v těle; volitelně posledni_servis → pristi_servis;
   - vrata/[id].js: GET s historií, PUT, DELETE; vrata/[id]/obnovit.js;
   - servisy/index.js: POST, přepočítá vrata.pristi_servis; servisy/[id].js: GET protokol, DELETE; servisy/[id]/obnovit.js;
   - terminy.js: GET {po_terminu, tento_mesic, pristi_mesic, k_pripomenuti, pruvodce:{firma,vrata,servis}, posledni_pripominky};
   - pripominky.js: POST {vrata_ids?}. Seskupí splatná vrata podle klienta a pošle jeden e-mail na klienta přes Resend:
     - From = EMAIL_ODESILATEL, Reply-To = firma.email_odpovedi, předmět s názvem firmy, text v jazyce klienta, HTML přes htmlEmailu z email_obal.js;
     - přeskočí klienty bez e-mailu nebo s posilat_pripominky=0 a vrata už připomenutá pro stejný termín;
     - limit 100 e-mailů za den na účet;
     - v režimu VYVOJ nic neposílá a vrací {odeslano:n, vyvoj:true}; v produkci bez klíče 503 kod email_nejde;
   - stitek.js: veřejné GET ?k=, jen čtení. Dotaz s komentářem „// mimo-uzivatele: veřejný štítek se hledá podle náhodného kódu z QR“. Vrací označení, druh, poslední servis a výsledek, příští servis, firmu a telefon. Při vypršelém předplatném nebo smazaných vratech jen firmu, resp. 404. Limit dotazů přes vLimitu z ochrana.js.

6. Frontend:
   - web/produkt.css: --barva-produktu: #a84300;
   - web/index.html: kostra DESIGN.md, application-name Gatelog, simtegen-jazyky "cs en", texty.js. Obrazovky úvod, termíny, vrata, detail, servis a účet podle pole design. Pravidla:
     - obnov() jen přes SimteGen.kdoJsem();
     - /api/navsteva zachovat;
     - window.ukaz zachovat pro platbu;
     - datum přes SimteGen.datum, počty přes SimteGen.pocet;
     - mazání s SimteGen.vratitelne, panely přes SimteGen.panel;
     - žádné confirm/alert;
   - logika obrazovek v web/aplikace.js (defer);
   - web/qr.js: vlastní deterministický QR kodér, byte mode, ECC M, verze 1–5, výstup SVG s fill currentColor. Načte se líně až v detailu nebo při tisku;
   - web/stitek.html: veřejná stránka štítku se stejnou kostrou, bez menu, s .nahlasit-chybu v hlavičce;
   - web/texty.js: SimteGen.slovnik se všemi klíči cs i en, včetně chyba.* a tvarů množného čísla (vrata, pripominka, klient).

7. Ukázková data play/ukazka.json (jen POST /api/klienti, /api/vrata, /api/servisy a uloz id):
   - SVJ Lipová 12 se 3 vraty, Autoservis Novotný s.r.o. se 2 vraty, rodina Dvořákova s 1 vraty, Pekárna U Mlýna s 1 vraty;
   - e-maily jen @example.cz, jeden klient bez e-mailu;
   - relativní data servisů (-400d, -350d, -330d, -200d, -20d), aby Termíny měly po termínu, tento i příští měsíc a historie měla 2–3 záznamy;
   - nastavení firmy se v ukázce nemění.

8. Doplnit play/piktogram.svg (sekční vrata + QR čtvereček v detailu, mřížka 24, do 14 od středu) a play/co_je_noveho.txt. Doplnit napoveda.json se 6 tématy: první vrata, zápis servisu, připomínky, QR štítek, tisk protokolu, export a smazání.

9. uat/scenare.json: ponechat scénáře šablony a převést akceptační scénáře (viz akceptace) na kroky proti API.

10. Spustit lokálně všechny kontroly:
    - kontrola_manifestu.py, bezpecnostni_kontrola.py, kontrola_migraci.py, kontrola_jazyku.py;
    - uat_kontrola.py proti wrangler pages dev;
    - vizualni_kontrola.py na 360/390/820/1180/1440 px, světle i tmavě, cs i ?jazyk=en.
    Pak push větve build/gatelog-v1 a PR. V PR vypsat odchylky k potvrzení majitelem.

## Soubory
- SPEC.md
- README.md
- data-manifest.json
- db/migrace/0007_servisni_kniha.sql
- gatelog.js
- functions/api/firma.js
- functions/api/klienti/index.js
- functions/api/klienti/[id].js
- functions/api/klienti/[id]/obnovit.js
- functions/api/vrata/index.js
- functions/api/vrata/[id].js
- functions/api/vrata/[id]/obnovit.js
- functions/api/servisy/index.js
- functions/api/servisy/[id].js
- functions/api/servisy/[id]/obnovit.js
- functions/api/terminy.js
- functions/api/pripominky.js
- functions/api/stitek.js
- web/index.html
- web/aplikace.js
- web/qr.js
- web/stitek.html
- web/texty.js
- web/produkt.css
- play/ukazka.json
- play/piktogram.svg
- play/co_je_noveho.txt
- napoveda.json
- uat/scenare.json
- web/zasady.html (generováno)
- web/podminky.html (generováno)
- web/zpracovatelska-smlouva.html (generováno)
- web/napoveda.html (generováno)
- ZAZNAM_O_ZPRACOVANI.md (generováno)

## Rizika
- E-maily klientům servisáka: doručitelnost a pověst odesílací domény. Zmírnění: posílá se jen na pokyn servisáka, jeden e-mail na klienta a termín, limit 100 za den, Reply-To na firmu, v textu kdo píše a jak se odhlásit (odpovědí). Klient s vypnutým příznakem posilat_pripominky nic nedostane. V manifestu je to deklarované jako zpracování na pokyn správce (role zpracovatel).
- Bez automatického odesílání: v1 nemá plánovač (Pages Functions cron nemají, .github je mimo dosah stavitele). Servisák musí Termíny otevřít. Majitel musí odchylku potvrdit; automatiku lze přidat později workflow v repu šablony.
- Vlastní QR kodér bez knihoven je chybové místo. Zmírnění: testovací vektory proti známým QR a ruční skenování třemi telefony (Android, iOS, čtečka v aplikaci banky) při validaci.
- Veřejný štítek je jediný veřejný endpoint. Kód má 10 znaků base32 (~50 bitů), endpoint jen čte, platí limit dotazů na adresu a vrací jen data bez osobních údajů klienta. Výjimka z filtru uzivatel_id je výslovně okomentovaná, bezpečnostní kontrola ji vypíše.
- Normy: kontrolní body jsou orientační podle EN 12453 a EN 13241, nejde o certifikovaný revizní protokol. Na protokolu je jedna věta „Servisní záznam, nenahrazuje revizi podle předpisů.“, aby servisák nesliboval víc.
- Ceník (149 Kč/měs., 1 490 Kč/rok) zapisuje SimteGen do web/cenik.json po schválení majitelem. Bez něj úvod ukazuje „ceník sdělí provozovatel“.
- Tisk štítků bez vlastního CSS (produkt smí jen --barva-produktu): štítky půjdou tisknout po jednom nebo jako mřížka .karta. Archy samolepek s přesnými rozměry nejsou zaručené.
- Demo za pár dní: rozsah je proto bez fotek, importu a týmu. Největší časová položka je QR kodér a připomínkový e-mail.

## Jak ověřit
Na telefonu (390 px) otevřít náhledovou adresu větve.
1. Na úvodu je vidět, co Gatelog dělá, jedna cena a přihlášení. Přihlásit se odkazem (ve vývojovém režimu je odkaz v odpovědi).
2. Nový účet ukáže na Termínech průvodce se 3 kroky a tlačítkem „Naplnit ukázkovými daty“. Klepnout na něj: Termíny ukážou velké číslo a sekce Po termínu, Tento měsíc a Příští měsíc s klienty ze @example.cz. Klient bez e-mailu má „zavolat“.
3. V Účtu vyplnit název firmy a telefon.
4. Na Termínech klepnout „Odeslat připomínky“: panel ukáže počet e-mailů, po odeslání toast a řádky „připomenuto dnes“. Druhé odeslání nic nepošle.
5. Vrata → SVJ Lipová 12 → Garáž 1 → „Zapsat servis“. Vyplnit body, jeden jako Závada, uložit. Toast s datem příští prohlídky, servis je nahoře v historii a vrata zmizí z Termínů.
6. V detailu ukázat štítek a naskenovat QR jiným telefonem. Otevře se stitek.html s označením vrat, daty servisu a „Zavolat servis“, bez jména klienta. „Vytisknout protokol“ dá čitelné PDF.
7. Smazat vrata → toast s Vrátit → vrátit, vrata jsou zpět i s historií.
8. V Účtu přepnout jazyk na English: všechny obrazovky anglicky, žádné české znaky.
9. Na tabletu (820 px) a notebooku (1440 px) mají Vrata seznam vlevo a detail vpravo, Termíny tabulku a boční sloupec s akcí.
10. Vypnout data a obnovit stránku: zůstane poslední obrazovka s pruhem offline, ne přihlášení.
CI musí projít zeleně: manifest, bezpečnost, migrace, jazyky, UAT a vizuální kontrola.

## Akceptační scénáře (CI je spustí proti API)
- Servisák A založí klienta s e-mailem, vrata s intervalem 12 měsíců a zapíše k nim servis s datem před 340 dny — v GET /api/terminy musí vidět tato vrata mezi vraty k připomenutí s vypočteným datem příštího servisu.
- Servisák A odešle připomínky ke splatným vratům — odpověď musí hlásit 1 odeslanou připomínku a druhé odeslání pro stejný termín musí hlásit 0 odeslaných.
- Návštěvník bez přihlášení otevře veřejný štítek podle kódu vrat účtu A — musí vidět označení vrat, datum posledního a příštího servisu a telefon firmy, ale ne jméno ani e-mail klienta.
- Účet B si vyžádá seznam vrat, detail vrat účtu A podle id a termíny — v seznamu ani v termínech nesmí vidět vrata, klienty ani servisy účtu A a detail cizích vrat musí skončit 404.
- Servisák A smaže vrata a hned je vrátí — vrata se musí znovu objevit v seznamu i s historií servisů.
- Servisák A si stáhne data účtu a pak účet smaže — export musí obsahovat jeho klienta, vrata i servis a veřejný štítek jeho vrat pak musí vracet 404.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._