# Gatelog — servisní kniha vrat a bran (v1.0, build 46)

Webová aplikace pro drobné servisní firmy vrat, bran a pohonů: evidence vrat
podle klientů (Vrata → Přidat klienta / Přidat vrata), zápis servisu s kontrolními body a tiskem protokolu, termíny
příštích prohlídek, připomínky klientům e-mailem jedním klepnutím (Termíny →
Odeslat připomínky, jednomu klientovi detail vrat → Odeslat připomínku) a veřejný QR štítek na vrata (`/stitek?k=KOD`), který ukazuje
servis vrat a kontakt na firmu, nikdy údaje klienta. Česky i anglicky (jazyk
zařízení, ručně v Účtu → Nastavení). Specifikace a odchylky k potvrzení: `SPEC.md`.

- Termín příští prohlídky počítá jen `prepocitejTermin` v `gatelog.js`: poslední prohlídka
  nebo montáž (nebo servis před evidencí) a k ní interval vrat. Oprava termín neposouvá.
  Dosavadní termíny podle toho jednorázově přepočetla migrace `0010_termin_bez_oprav.sql`.
- Zápis servisu: neoznačený bod prohlídky se uloží jako v pořádku a říká to tlačítko uložení,
  u opravy a montáže jako nehodnocený. Výsledek bez předvolby je povinný, jakmile některý bod
  není v pořádku; hlídá to i server (`vysledek_chybi`). Chybějící výsledek se hlásí jen při
  uložení a přepnutí druhu hlášku smaže.
- E-mail klienta ukazuje jen detail vrat v přihlášené aplikaci, nikdy štítek ani protokol.
- Termíny na tabletu a počítači mají sloupec Stav, jen když ho některý zobrazený řádek té tabulky potřebuje.
- Přidání vrat: klient se vybírá z nabídky (`klient_id`), samotné jméno vždy založí nového.
  Nabídka hledá i podle adresy, e-mailu a telefonu a zůstává otevřená, dokud si člověk nevybere.
  E-mail a telefon známého klienta se jen doplní, vyplněné se nepřepíšou.
- Účet je rozcestník: Firma, Předplatné, Nastavení, Pomoc; odhlášení, data a smazání účtu pod ním.

- Frontend: `web/index.html` + `web/aplikace.js` (obrazovky podle `#adresy`),
  `web/stitek.html` + `web/stitek.js` (veřejný štítek), `web/odhlaseni.html` +
  `web/odhlaseni.js` (odhlášení příjemce připomínek), `web/kontakt.html` +
  `web/kontakt.js` (Kontakt a nahlášení obsahu: e-mail kontaktního místa
  z `kontakt_email` v manifestu a formulář, který připraví e-mail oznamovatele;
  odkaz v Účtu pod Pomoc, v patičce a na štítku), `web/qr.js` (QR kodér bez
  knihoven, načítá se až po otevření QR štítku v detailu vrat), slova v `web/texty.js`.
- API: `functions/api/{firma,klienti,vrata,servisy,terminy,pripominky,stitek,odhlaseni-pripominek}`,
  sdílené pomůcky v `gatelog.js`, data v migracích `db/migrace/0007_servisni_kniha.sql`,
  `0008_odhlasene_adresy.sql`, `0009_odhlasovaci_odkazy.sql` a `0010_termin_bez_oprav.sql`.
- Smazání účtu: `functions/api/ucet/smazat/_middleware.js` smaže tabulky produktu po jednom
  příkazu a pak předá šablonovému `smazat.js` (jedna dávka přes všechny tabulky přetekla
  v lokální D1 limit podžurnálu: `SQLITE_CANTOPEN`). Účet s nákupem v Google Play bez
  potvrzení `{"play":"vim"}` nechá celý na šabloně (ta ho odmítne s 409). Odhlášené adresy
  příjemců zůstávají: sloupec `odhlasene_adresy.uzivatel_id` je vždy NULL (drží jen jednotný
  tvar tabulek, jediný zápis v `odhlaseni-pripominek.js` ho nevyplňuje), takže řádek nepatří
  žádnému účtu, jak říkají zásady. `functions/api/ucet/_middleware.js` patří modulu Google Play.
- Aplikace pro Android (Google Play, TWA): sekce `aplikace` v manifestu, `play/piktogram.svg`
  (vrata s QR štítkem), na přihlášení „Vyzkoušet ukázku“ (`data-ukazka`), v Účtu nákup přes
  Google Play (`data-predplatne-play`); objednávka fakturou (`data-objednavka`) jen na webu:
  posledních 7 dní zkušební doby, 14 dní předplatného a po vypršení, jindy je v Účtu jen znění
  souhlasu spotřebitele k přečtení. Ve zkušební době karta předplatného v prohlížeči ukazuje
  cenu z `web/cenik.json` a den, od kterého půjde objednat (den jen v Česku).
  V prohlížeči je v Účtu → Nastavení i Přidat na plochu.
  Kontakt a náhled štítku (`?z=aplikace`) mají „Zpět do aplikace“.
- Připomínky jdou lidem, kteří nejsou naši zákazníci, proto mají pojistky: 20 volání
  za hodinu a 10 e-mailů denně na zkušební účet, 100 na skutečně zaplacený (ochranná
  lhůta po nezaplacené objednávce se za zaplacení nepočítá; atomicky v D1 před
  každým e-mailem), oddělené denní stropy produktu pro zkušební a placené účty, bez
  odkazů a odřádkování v textech od zákazníka, Reply-To jen na ověřený přihlašovací
  e-mail účtu a odkaz na odhlášení s náhodným tokenem pro každý e-mail (v databázi jen
  jeho otisk; seznam odhlášených adres platí pro všechny účty).
- Ukázková data `play/ukazka.json`, akceptační scénáře `uat/scenare.json`,
  nápověda `napoveda.json`. Ukázkový účet (`ukazka-…@ukazka.invalid`, v kontrolách
  `ukazka@example.cz`) má v panelu připomínky předvyplněnou vymyšlenou firmu,
  účet zákazníka nikdy (`ukazFirmuVPanelu` v `web/aplikace.js`). Firmu panel chce,
  jen když je mezi příjemci skutečná adresa: připomínka na vymyšlenou
  (`vymyslenaAdresa` v `gatelog.js`, např. `@example.cz`) se jen zapíše, e-mail
  neodejde. Na telefonu je při otevřeném panelu spodní menu skryté.

# Šablona s pamětí (pravidla)

Repozitář vznikl ze šablony `simtegen-sablona-pamet`: produkt, který si smí
pamatovat data zákazníka. Oproti základní šabloně nese účty (přihlášení
jednorázovým e-mailovým odkazem, žádná hesla), databázi Cloudflare D1
s primární instancí v EU a hotová GDPR API. Pravidla:

- **`web/` je frontend, `functions/` je API.** Frontend zůstává statická
  stránka bez závislostí a build systému; serverová logika jsou Cloudflare
  Pages Functions — čisté JS soubory, žádné závislosti, sdílené pomůcky
  v `spolecne.js` (mimo `functions/`, aby se nestaly routou).
- **Každá nová tabulka = tři kroky.** Migrace v `db/migrace/NNNN_*.sql`
  (append-only, aplikuje ji CI), sloupec `uzivatel_id` (export a smazání
  účtu jsou generické právě přes něj) a záznam v `data-manifest.json`
  (`ukladame`: entita, účel, pole, retence). CI shodí build, když něco
  z toho chybí.
- **Právní texty se nikdy nepíšou ručně.** `web/zasady.html`,
  `web/podminky.html`, `web/zpracovatelska-smlouva.html`,
  `web/odstoupeni-formular.html`, `ZAZNAM_O_ZPRACOVANI.md` i
  `POSTUP_PRI_INCIDENTU.md` generuje `python3 vykresli_zasady.py`
  z manifestu (texty verze 2.1 = právní revize 23. 11. 2026, verzi
  a účinnost nese generátor); CI je porovnává se skutečností. Údaje firmy
  (IČO, sídlo, DIČ, zápis v OR, kontakt, DPH, datová schránka, odpovědná
  osoba) doplňuje SimteGen sám; prázdný slot se vykreslí červeně jako
  „(doplnit …)“ — s ním se do produkce nejde. Sloty
  `obsah_zakaznika_popis` a `subjekty_obsahu` popisují, co do produktu
  vkládá zákazník (čl. 2 zpracovatelské smlouvy) — vyplňuje stavitel podle
  produktu (u produktu, který mluví anglicky, i `obsah_zakaznika_popis_en`
  a `subjekty_obsahu_en`). **Položka `ukladame`, která drží údaje
  o zákaznících zákazníka** (motoristé, koncoví zákazníci, kontakty jeho
  klientů), dostane `"role": "zpracovatel"` — pak není v tabulce správce
  v zásadách ani v části A záznamu, ale ve zpracovatelské části. Účet
  zákazníka, jeho nastavení a vlastní data dílny zůstávají bez `role`
  (tam jsme správce). Generátor i kontrolu si stavitel obnovuje ze šablony při každé
  stavbě, takže nová verze právního balíku dojde do každého produktu.
- **Objednávka předplatného je v aplikaci** (`POST /api/objednavka`):
  rozsah, délka a cena před tlačítkem, tlačítko „Objednávka zavazující
  k platbě“, u spotřebitele zvláštní souhlas se zahájením před 14denní
  lhůtou (§ 1837 písm. a) s potvrzením e-mailem. Fakturační údaje zůstávají
  v databázi produktu (kopie e-mailem na `KONTAKT_EMAIL` z manifestu), do
  issue jen číslo a délka. Ceník do aplikace dodá stavitel ze schválené
  ceny (`window.CENIK`). **Fakturu vystaví firma sama:** SimteGen na issue
  reaguje, přidělí číslo a částku (ze schválené ceny) a spustí workflow
  **Faktura** v repu šablony (`.github/nastroje/faktura.py`: PDF s QR
  platbou, e-mail zákazníkovi, kopie firmě, objednávka `fakturovana`).
  Platbu potvrdí majitel jednou větou („zaplaceno“ přes ARGA) → workflow
  **Platba** zapíše předplatné a deník plateb a napíše zákazníkovi.
- **E-maily šablony jdou jako text + HTML** ve značce produktu (název
  a čtvereček v barvě z `web/produkt.css`, dole drobně „aplikace od
  SimteGen“): přihlašovací odkaz, objednávka, upomínky, faktura, platba.
  HTML skládá z textové části `email_obal.js` — infrastruktura šablony,
  needituj ho; stavba ho obnoví. Text e-mailu zůstává záznamem, HTML nepřidává
  žádné věty.
- **Ven se volá jen to, co manifest deklaruje** (`sluzby_treti_strany`).
  Frontend nevolá ven vůbec — jen vlastní `/api/`; `web/_headers` (CSP) to
  vynutí i v prohlížeči.
- **Každý endpoint ví, kdo volá.** Soubor ve `functions/api/` bez
  `if (!data.uzivatel) return json(…, 401)` CI odmítne; veřejný endpoint se
  deklaruje v manifestu: `"verejna_api": [{"soubor": "functions/api/x.js",
  "proc": "…"}]`. SQL jen `prepare("text").bind(hodnoty)` a každý dotaz na
  data zákazníka filtruje `uzivatel_id` (`bezpecnostni_kontrola.py`).
- **Migrace, která maže nebo přepisuje data** (`DROP`, `DELETE`, `UPDATE`,
  přejmenování), projde CI jen se schválením majitele podepsaným SimteGenem
  (`kontrola_migraci.py`, `db/migrace/schvalene.json`). Přidání tabulky nebo
  sloupce schválení nepotřebuje; nasazenou migraci nikdy neměň — přidej novou.
- **Akceptační scénáře jsou zadání, které se spouští.** `uat/scenare.json`
  převádí scénáře ze schválené specifikace na kroky proti API; CI
  (`uat_kontrola.py`) spustí produkt lokálně (`wrangler pages dev`, lokální
  D1 z migrací), přihlásí účty A a B a scénáře projde. Krok:
  `{"jako": "A"|"B"|"nikdo", "pozadavek": "GET /api/…", "telo": {…},
  "ocekavam": 200 nebo [403, 404], "obsahuje": […], "neobsahuje": […],
  "uloz": {"jmeno": "cesta.v.json"}}`, uložené hodnoty se dosazují jako
  `{jmeno}`. Scénář s polem `"oprava": "H123"` je regresní test nahlášené
  chyby: SimteGen ověří, že na verzi před opravou selže. Navíc CI samo: každý endpoint bez přihlášení odpoví 4xx a účet
  B na žádném GET, který viděl A, nedostane text, který A zapsal.
- **Merge do `main` jde jen se zeleným CI** (povinná kontrola `deploy`
  v pravidle repozitáře) — platí i pro majitele.
- **Nasazuje se výhradně merge do `main`.** Stavitel pushuje jen větve
  `build/*`; preview má **vlastní databázi** `<repo>-db-nahled`, takže se
  test nikdy nedotkne zákaznických dat.
- **`.github/` patří člověku.** Token SimteGenu na workflow soubory nemá
  právo, GitHub takový push odmítne celý.
- Časy v databázi jsou unixové sekundy (INTEGER); tokeny se ukládají jen
  jako SHA-256 otisky.

Přihlášení s proměnnou `VYVOJ=ano` (náhled: `[env.preview.vars]`
ve `wrangler.toml.sablona`; lokální testy) běží ve **vývojovém režimu** —
odkaz se vrací v odpovědi místo e-mailu. Takové nasazení se nesmí vydávat za
skutečnou přihlašovací hranici. Produkce `VYVOJ` nemá a odkaz nikdy nevrátí:
bez `RESEND_API_KEY`/`EMAIL_ODESILATEL` (org secret + variable) odpoví 503.

Produkční URL: `https://<název-repa>.pages.dev`, preview:
`https://<větev>.<název-repa>.pages.dev`. Postup při úniku dat:
`POSTUP_PRI_INCIDENTU.md`.

**Předplatné je součást šablony, peníze ne.** Každý účet má zkušební
období (`ZKUSEBNI_DNI` v `predplatne.js`), pak platí jen to, co je
v tabulce `predplatne` (`plati_do`). Middleware dává každému požadavku
`context.data.predplatne` (stav `zkusebni` / `aktivni` / `vyprselo`),
`/api/ja` ho vrací frontendu a **produktové** API se hlídá jedním řádkem:
`const stop = vyzadujPredplatne(context); if (stop) return stop;` (402).
Účet, export, smazání a přihlášení se nehlídají nikdy — práva zákazníka
nevyprší. Platbu vidí jen člověk (banka); zapíše ji workflow **Platba**
z objednávky po jeho slově, nebo ručně workflow **Predplatne** (e-mail,
počet měsíců, poznámka) — obojí z repa šablony pro kterýkoli produkt
(vstup `projekt`). Aplikace s platbou nikdy nepracuje, jen čte `plati_do`.

**Aplikace do Google Play je modul, ne jiný produkt.** Sekce `aplikace`
v `data-manifest.json` (balíček, název ≤ 30, krátký název ≤ 12, popis ≤ 80,
otisky podpisového klíče) a `python vykresli_aplikaci.py` z webu udělají
instalovatelnou aplikaci: manifest, ikony z návrhového systému, offline
stránku, service worker (nikdy nesahá na `/api/`), `.well-known/assetlinks.json`
a odkazy v `index.html`. Nic z toho se needituje ručně — CI to porovnává
s generátorem. Balíček se po prvním vydání nesmí změnit nikdy. Sestavení
a nahrání na interní kanál dělá workflow **Vydani** v repu šablony (vstup
`projekt`); do produkce aplikaci pouští majitel klepnutím v Play Console.

**Vyhledávače a náhledy odkazů.** `python vykresli_seo.py` z manifestu
(`produkt`, `popis` ≤ 160 znaků, `adresa`) zapíše do hlavičky
`web/index.html` blok mezi `<!-- SEO: … -->` a `<!-- /SEO -->` (popis,
Open Graph, Twitter karta, kanonický odkaz) a soubory `web/robots.txt`
a `web/sitemap.xml`. Mimo blok generátor nic nepřepisuje; v indexu bez
bloku ho vloží před `</head>`. CI blok i soubory porovnává s generátorem.
`adresu` doplňuje SimteGen — bez ní se kanonický odkaz, `og:url`, obrázek
náhledu a sitemap vynechají, nikdy se nehádají. Volitelné `sdileci_obrazek`
(`"og.png"`) přidává SimteGen bot PR spolu s obrázkem `web/og.png`
1200 × 630 (studio): náhled odkazu pak ukáže kartu produktu místo ikony
a Twitter velkou kartu; CI hlídá, že soubor existuje a má ten rozměr.

**Nápověda.** `napoveda.json` v kořeni (úvod, 1–12 témat, nejvýš 30 častých
otázek; jen obyčejný text, bez HTML a odkazů — formát v hlavičce
`vykresli_napovedu.py`) píše stavitel při každé stavbě; časté otázky
z opakovaných dotazů zákazníků přidává SimteGen PR (`prirucka.py`).
`python vykresli_napovedu.py` z něj vygeneruje `web/napoveda.html` (kostra
aplikace, platí pro ni kontrola návrhu i vizuální kontrola) a do patičky
`web/index.html` vloží odkaz „Nápověda“ před odkaz na zásady. CI stránku
i odkaz porovnává s generátorem; produkt bez `napoveda.json` CI nekontroluje
(vyžaduje ho předkontrola SimteGenu při stavbě). Z nápovědy odpovídá agent
podpory na dotazy zákazníků.

**Schránka je součást šablony.** Zákazník píše z aplikace
(`POST /api/hlaseni`, tabulka `hlaseni`), text se šifrovaně (s anonymním otiskem účtu, bez e-mailu) zrcadlí
jako issue se štítkem `hlaseni` do tohoto repa (org secret
`GITHUB_ISSUES_TOKEN`, jen produkce). Firma issue přečte a udělá triage;
odpověď je komentář začínající `odpoved:` od majitele nebo firmy — workflow
**Odpoved** ji zapíše k hlášení a zákazník ji vidí v aplikaci. Schránka se
nehlídá předplatným.

**Metriky jsou čísla, ne řádky.** Workflow **Metriky** (plánovaně v repu
šablony pro každý produkt s databází `<repo>-db` na Cloudflare — seznam
si zjistí sám, org variable `SIMTEGEN_PRODUKTY` je jen volitelný přepis; ručně kdekoli
s `projekt`) spočítá účty, aktivitu, zkušební období, předplatné, platby
(deník `platby` plní workflow Predplatne), hlášení a počty řádků
produktových tabulek, a uloží je do větve `metriky` repa šablony
(`produkty/<repo>.json`). SimteGen je odtud čte pro měsíční revizi.
Žádná osobní data tudy neprojdou — jen COUNT.

**Úvodní obrazovka je zároveň přihlášení.** Cizí návštěvník musí za deset
sekund pochopit, co produkt dělá, co stojí a že ho 30 dní zkouší zdarma;
texty píše stavitel podle kontraktu kandidáta, cena je ze schválené
cenotvorby (`window.CENIK`). Zobrazení se počítají anonymně
(`POST /api/navsteva`, tabulka `navstevy`: den, stránka, počet — agregát
bez `uzivatel_id`, deklarovaný v manifestu pod `agregaty`; CI hlídá, že
v agregátech není žádný osobní sloupec). Metriky pak vidí celý řetěz od
zobrazení po druhou platbu.

**Odkud zákazník přišel, zapisuje šablona sama — nesahej na to.**
**Chyby, na které zákazníci narazí, se počítají samy — nesahej na to.**
`web/simtegen.js` při chybě skriptu pošle `POST /api/chyba-stranky`
(obrazovka a místo v našem kódu `soubor:řádek`, každé místo jednou za
načtení, nejvýš pět; **nikdy text chyby**). Endpoint
(`functions/api/chyba-stranky.js`, infrastruktura) jen sčítá do agregátu
`chyby_stranek` (migrace `0930_chyby_stranek.sql`: den, obrazovka, místo,
počet; cizí hodnoty = `jine`, nejvýš 200 řádků denně). Metriky z něj nesou
součty a nejčastější místa revizorovi a ověřovateli podpory; zásady
a Bezpečnost údajů (Diagnostika) to uvádějí samy.

`functions/api/_middleware.js` (obnovuje ho každá stavba) přečte
`utm_source` / `utm_campaign` z adresy stránky, na které si zákazník řekl
o přihlašovací odkaz (prohlížeč ji posílá v hlavičce Referer). Štítek
dostane jen nově založený účet (sloupce `zdroj`, `kampan` v `uzivatele`,
migrace `0910_zdroje.sql`), návštěvy podle zdroje se jen sčítají
(`zdroje_navstev`). Nic se neukládá v prohlížeči, zásady i Bezpečnost
údajů to popisují samy. Přihlašovací formulář proto nech na úvodní
stránce, kam vedou odkazy z propagace.

**Od používání k placení — šablona, ne produkt** (migrace `0920_konverze.sql`):

- *Pruh se zkušebním obdobím* kreslí `web/simtegen.js` nad obsahem: kolik
  zbývá, posledních 7 dní a po vypršení s tlačítkem „Předplatit“, které
  otevře platbu, jakou produkt má (v aplikaci z Google Play jen Google Play).
  Konec zkušební doby bere z `/api/ja` — počítá ho tvůj `predplatne.js`;
  člen týmu, který neplatí, dostane `platce: false`.
- *Upomínky e-mailem* posílá denně workflow **Upominky** z repa šablony
  (2–3 dny a den před koncem, po konci; každá jednou, `upominky`). Konec
  zkušební doby si bere z `zkusebni_doba`, kam ho `functions/api/_middleware.js`
  opisuje při každém `/api/ja`. Bez `RESEND_API_KEY` se nic neposílá.
  Týž běh posílá i **odpověď na hlášení**: když firma hlášení vyřídí nebo
  odloží (`hlaseni.odpoved` + stav `vyrizeno`/`odlozeno`, posledních 3 dny),
  zákazník dostane odpověď e-mailem — jednou za odpověď (`upominky`, druh
  `odpoved_<hlášení>_<změněno>`), jen když to zásady uvádějí (entita
  `hlaseni`: „o odpovědi vás upozorníme e-mailem“).
- *Ukázková data*: tlačítko `data-ukazkova-data` v prázdném stavu nahraje do
  vlastního účtu data z `play/ukazka.json` (zveřejní je `vykresli_aplikaci.py`
  jako `web/ukazka.json`), pruh je jedním klepnutím odstraní
  (`functions/api/ukazka-uctu.js`, `ukazkova_data`). Kroky jen zakládají
  záznamy přes API produktu.
- *Metriky* z toho počítají konverzi zkušební doby na platbu a odeslané
  upomínky; ukázková data se do použití nepočítají.

**Offline není odhlášení.** Kdo je přihlášený, zjišťuj jen přes
`SimteGen.kdoJsem()` z `web/simtegen.js` (`prihlasen` / `odhlasen` /
`offline`). Přihlašovací obrazovku ukaž jen při `odhlasen`, tedy když server
řekne `prihlasen: false` nebo 401. Při `offline` (slabý signál, výpadek, 5xx)
nech poslední obrazovku a zavolej `SimteGen.offline(obnov)`. Pruh s „Zkusit
znovu“ zkusí načíst znovu i sám po návratu signálu. Po úspěchu zavolej
`SimteGen.spojeno()`. Vzor je `obnov()` v `web/index.html`.

**Design je součást zadání.** `web/styl.css` je jediný návrhový systém
(barvy, písma, rozměry, komponenty) a `DESIGN.md` říká, jak z něj skládat
obrazovku: čtyři stavy (prázdný, načítání, chyba, úspěch), hlavní akce
v dosahu palce, dotykové cíle 44 px, žádné vlastní barvy ani externí
písma. CI hlídá deterministickou část (styl.css, viewport, žádné externí
styly); recenzent hlídá zbytek a vzhled webového formuláře vrací.

