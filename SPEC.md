# Specifikace — build 39

Čtyři opravy hotového Gatelogu bez přestavby. Formuláře se na pomalé síti neodešlou dvakrát a karta předplatného na webu ve zkušební době ukáže cenu i den, od kterého půjde objednat. Panel připomínky při chybě načtení nenabídne prázdný formulář firmy a velké číslo v Termínech bude počítat přesně ta vrata, kterých se odeslání týká. Data, migrace, manifest, právní texty, souhlas spotřebitele ani nákup v Google Play se nemění.

## Placená hodnota (proč přijde druhý nákup)
Platí se dál za evidenci vrat, historii servisů a hlídání ročních prohlídek s připomínkami klientům (199 Kč za firmu a měsíc). Historie a termíny přibývají s každým klientem, proto firma předplatné obnovuje; opravy chrání správnost evidence a zákazníkovi včas ukážou cenu.

## Design (obrazovky, navigace, stavy)
Návrhový systém v4 zůstává. Nepřibývá obrazovka, položka menu ani hlavní tlačítko.

BARVA: signální oranžová #a84300 podle výstražného majáku a pruhů na vratech, na papíře #f6f4ef kontrast 5,5:1, v tmavém režimu #f08a4b. Beze změny.

NAVIGACE: Termíny, Vrata, Účet. K odeslání připomínek vedou z Termínů dvě klepnutí.

DOTČENÉ OBRAZOVKY

1) Účet (#obrazovka-ucet, přehled), karta předplatného (#predplatne-karta)
- Ve zkušební době na webu shora dolů: dosavadní „Zkušební období: zbývá … (do …)“, cena „199 Kč za firmu a měsíc“ a věta o objednání.
- Cena se bere z web/cenik.json přes data-cena="doporuceni" a data-cena-jednotka="doporuceni", stejně jako na úvodu. V cizině je v měně zákazníka.
- Věta česky: „Předplatné půjde objednat od {datum}, {pocet} před koncem zkušební doby.“
- Věta anglicky: „You can order the subscription from {datum}, {pocet} before your trial ends.“
- Věta je vidět jen do otevření objednávky. Pak se pod kartou ukáže dosavadní karta „Objednat předplatné“.
- Souhlas spotřebitele k přečtení zůstává pod kartou, znění se nemění.
- Mimo Česko je vidět cena, ale ne věta ani souhlas: objednávka na fakturu je jen pro Česko a šablona to tam už píše.
- V aplikaci z Google Play není z toho vidět nic, zůstává jen nákup přes Google Play. Dokud stránka neví, že běží v prohlížeči, cena i věta jsou skryté.
- Když se ceník nenačte, zůstane „Ceník sdělí provozovatel.“ jako na úvodu.
- Hlavní akce: „Objednávka zavazující k platbě“, jen když je objednávka otevřená.

2) Pruh zkušební doby (kreslí šablona)
- Tlačítko „Předplatné“ odskočí na kartu předplatného s cenou, ne na rozbalovací souhlas pod ní.
- V posledních 7 dnech tlačítko „Předplatit“ vede na kartu objednávky jako dosud.

3) Termíny (#obrazovka-terminy, přehled)
- Velké číslo je počet vrat, kterých se týká „Odeslat připomínky“, včetně příštího měsíce. Vrata bez e-mailu, s vypnutými připomínkami nebo s už odeslanou připomínkou se nepočítají; v seznamu zůstávají se svým stavem.
- Popisek „vrat k připomenutí“ a hlavní akce „Odeslat připomínky“ zůstávají.

4) Detail vrat (#obrazovka-detail, přehled), panel „Odeslat připomínku“
- Když se firma nenačte, panel ukáže klienta, vrata a hlášku. Formulář ani tlačítko k odeslání v něm nejsou, zůstává „Zrušit“. Nové klepnutí na „Odeslat připomínku“ načtení zopakuje.
- Hláška česky: „Údaje vaší firmy se nepodařilo načíst. Zkuste to prosím za chvíli znovu.“
- Hláška anglicky: „Your company details could not be loaded. Please try again in a moment.“
- Bez signálu se ukáže dosavadní „Bez připojení — zkontrolujte signál a zkuste to znovu.“

5) Formuláře (Přidat vrata, Klient, Zápis servisu, Údaje firmy, objednávka, Napište nám)
- Tlačítko při odesílání zešedne (hotový stav .tlacitko:disabled) a nejde použít. Po chybě se vrátí a vyplněné údaje zůstanou.

BEZE ZMĚNY: Úvod s cenou a tlačítkem „Poslat přihlašovací odkaz“ (#obrazovka-prihlaseni), seznam Vrata, Protokol.

TABLET A NOTEBOOK: rozložení zůstává. Číslo v Termínech je v pravém sloupci (.s4), karta předplatného v levém sloupci .dva-sloupce, detail vrat vedle seznamu.

STAVY: prázdný, načítací a úspěšný stav se nemění. Nový je jen chybový stav v panelu připomínky.

## Plán
1. ZÁMEK ODESÍLÁNÍ (web/aplikace.js). Přidat pomůcku zamkni(tlacitko):
   - Když už tlačítko odesílá (aria-busy), vrátí null a obsluha skončí.
   - Jinak nastaví disabled a aria-busy a vrátí funkci, která obojí zruší.
   - Zamkne se synchronně před voláním api() a odemkne po každé odpovědi, i po chybě nebo výpadku sítě.
   - Po chybě vrátí fokus na tlačítko, pokud ho mezitím nedostalo pole s chybou.

2. Zámek použít u všeho, co zakládá záznam: form-vrata (i s novým klientem), form-klient, form-servis, form-firma, panel připomínek (#pp-odeslat), #objednavka-poslat a #hlaseni-poslat. Tlačítko formuláře najít přes [type="submit"], nová id nejsou potřeba. Přihlášení a ukázka už se zamykají samy.

3. Zámek nesmí povolit předčasně. otevriServis() a ukazPanelPripominek() dnes nastavují disabled = false, takže by zavření a nové otevření během odesílání tlačítko odemklo. Obě místa musí běžící odesílání respektovat.

4. CENA V ÚČTU (web/index.html). Do #predplatne-karta mezi #predplatne-text a data-predplatne-play přidat dva prvky, oba výchozí hidden:
   - #predplatne-cena s data-cena="doporuceni" a data-cena-jednotka="doporuceni"
   - #predplatne-objednat pro větu s datem

5. Souhlas k přečtení (#objednavka-nahled) přesunout z #objednavka-obal těsně před něj, výchozí hidden, text beze změny. V obalu s data-objednavka zůstane jen karta objednávky. Obal bude hidden, dokud objednávka není otevřená. Tlačítko „Předplatné“ ze šablony pak samo najde kartu předplatného; simtegen.js se needituje.

6. ZOBRAZENÍ (web/aplikace.js, ukazPredplatne):
   - Cena: jen stav zkusebni a jen v prohlížeči, tedy <html> má sg-web a nemá sg-v-aplikaci.
   - Věta: totéž, objednávka ještě není otevřená a <html> nemá sg-mimo-cesko.
   - Souhlas k přečtení: objednávka není otevřená, prohlížeč, ne mimo Česko.
   - Třídy na <html> přicházejí až po načtení, proto se zobrazení přepočítá MutationObserverem na atribut class.
   - Styl do produkt.css nepatří, CI tam dovolí jen barvu.

7. DEN OTEVŘENÍ. Jedna funkce denObjednavky(plati_do) vrátí začátek kalendářního dne 7 dní před koncem zkušební doby. Použije ji věta i podmínka otevření, takže se nerozejdou. Pravidla pro aktivní předplatné (14 dní) a po vypršení se nemění.

8. NÁVRAT Z ÚČTU (web/aplikace.js). Pruh otevře Účet bez změny adresy, takže klepnutí na „Termíny“ z původní obrazovky Termíny dnes neudělá nic. Ve společné obsluze kliknutí: když položka menu vede na adresu, která už platí, zavolat prejdi(). Bez toho by zákazník po odskoku uvízl v Účtu.

9. PANEL PŘIPOMÍNKY (web/aplikace.js):
   - nactiFirmu() bude vracet výsledek volání.
   - Detail vrat: není-li firma načtená, nejdřív ji načte. Při chybě otevře panel bez formuláře a bez odesílacího tlačítka a do #pp-chyba dá textChyby(v, t("pripominky.firma_nenactena")).
   - Prázdný formulář je správný jen tehdy, když server odpověděl, že firma ještě není vyplněná.
   - Stejnou pojistku dostane hromadné „Odeslat připomínky“ a návrat formuláře po odpovědi firma_chybi. Je to tentýž panel a stejně by přepsal název i e-mail firmy.

10. ČÍSLO V TERMÍNECH (functions/api/terminy.js). k_pripomenuti bude rovno vrat, tedy stejné hodnotě jako k_odeslani.vrat, místo po.length + tento.length. Upravit komentář v hlavičce. Frontend se kvůli tomu nemění.

11. TEXTY (web/texty.js, česky i anglicky): predplatne.objednat_od a pripominky.firma_nenactena ve znění z pole design. Počet dní přes SimteGen.pocet(7, "sg.dny"), datum přes SimteGen.datum.

12. TESTY (uat/scenare.json). Stávající scénáře neměnit, přidat dva:
   a) Za scénář o připomínce jednomu klientovi. Účet A vyplní firmu, přidá vrata po termínu klientovi bez e-mailu a vrata s posledním servisem před 340 dny klientovi s e-mailem. GET /api/terminy uloží k_odeslani.vrat jako {vrat}, další GET musí obsahovat "k_pripomenuti":{vrat}, (s čárkou). POST /api/pripominky s prázdným tělem musí vrátit "vrat":{vrat}, a další GET "k_pripomenuti":0,.
   b) Nepřihlášený: GET / obsahuje id="predplatne-cena" a data-cena="doporuceni", GET /texty.js obsahuje nové věty česky i anglicky.

13. DOKUMENTACE. SPEC.md přepsat na tuto stavbu, číslo buildu v SPEC.md i README.md nastavit podle aktuální stavby a projít zbytek textu. V README upravit odstavec o Účtu (cena a den objednání ve zkušební době). play/co_je_noveho.txt: „Na pomalém připojení se vrata ani klient neuloží dvakrát. Číslo v Termínech teď přesně říká, kolika vrat se připomínky k odeslání týkají. Když se údaje firmy nepodaří načíst, aplikace to napíše a uložené údaje zůstanou.“ O ceně na webu tam nesmí být nic, text se ukazuje v Google Play.

14. KONTROLY. Spustit kontrola_manifestu.py, kontrola_jazyku.py, bezpecnostni_kontrola.py, uat_kontrola.py a vizualni_kontrola.py. Body 1–9 navíc projít v prohlížeči se zpomalenou sítí a se zablokovaným /api/firma a výsledek napsat k předání stavby.

DATOVÝ MODEL: beze změny. Žádná nová tabulka, pole, migrace ani retence, žádné nové zpracování údajů ani příjemce, proto ani nová verze zásad či podmínek.

## Doplněno po nezávislé recenzi
- Vrata (#obrazovka-vrata): pod polem „Hledat“ je řádek s počtem klientů a vrat v seznamu, např. „1 klient · 1 vrata“. Po hledání jména je hned vidět, že se nic neuložilo dvakrát. Hledání najde podle jména i klienta, který zatím nemá vrata.
- Panel „Odeslat připomínku“ i „Odeslat připomínky“ v ukázkovém účtu: název a telefon firmy jsou předvyplněné vymyšlenými údaji („Ukázkový servis vrat“, +420 600 000 001) a jdou přepsat. Účtu zákazníka se nepředvyplní nikdy, odesláním se totiž uloží jako jeho firma.
- Druhé odeslání pro stejný termín: v detailu vrat znovu „Odeslat připomínku“. Panel řekne, kdy připomínka odešla, a tlačítko k odeslání v něm není.
- Nápověda: anglický úvod zkrácen pod 20 slov.
- Délka odstavců v podmínkách užívání se nemění: je to právní text a zadání ho měnit zakazuje.

## Soubory
- web/aplikace.js (zámek odesílání, karta předplatného, panel připomínky, návrat přes menu)
- web/index.html (cena a věta v kartě předplatného, přesun souhlasu k přečtení beze změny znění)
- web/texty.js (dva nové texty česky a anglicky)
- functions/api/terminy.js (k_pripomenuti = počet vrat k odeslání)
- uat/scenare.json (dva nové scénáře, spouští je uat_kontrola.py v CI)
- play/co_je_noveho.txt (co se změnilo pro zákazníka)
- SPEC.md (popis této stavby)
- README.md (číslo buildu a odstavec o Účtu)
- napoveda.json (doplněno při stavbě: jedna věta o velkém čísle v Termínech, česky i anglicky; web/napoveda.html z ní vykreslí vykresli_napovedu.py)

## Rizika
K ROZHODNUTÍ MAJITELE (tato stavba to nemění)
- Roční cena na webu nejde objednat. Ceník má 1 990 Kč za rok, ale objednávka na webu počítá 12 × 199 = 2 388 Kč. Karta proto ukáže jen měsíční cenu, stejně jako úvod. Doporučuji to opravit samostatným zadáním.
- Formulář „Údaje firmy“ přímo v Účtu má stejnou slabinu jako panel: když se údaje nenačtou, je prázdný a uložení by je přepsalo. Zadání mluví jen o panelu, proto ho nechávám být.

CO ZADÁNÍ LEHCE PŘESAHUJE
- Pojistka proti prázdnému formuláři platí i pro hromadné „Odeslat připomínky“, protože jde o tentýž panel.
- Oprava menu po odskoku do Účtu (krok 8). Bez ní by tlačítko „Předplatné“ zákazníka zavedlo na místo, odkud se klepnutím na „Termíny“ nevrátí.

ZNÁMÁ OMEZENÍ
- Objednávka se otevře od půlnoci uvedeného dne, tedy nejvýš o 24 hodin dřív než dnes. Jinak by věta slibovala den, kdy to ráno ještě nejde. V těch hodinách pruh ještě píše „Předplatné“ a vede na otevřenou kartu objednávky.
- Zámek brání dvojímu klepnutí. Když ale server vrata uloží a ztratí se jen odpověď, zákazník uvidí chybu a dalším uložením založí druhá. Úplná ochrana by potřebovala změnu na serveru a v databázi, což zadání vylučuje.
- Číslo v Termínech odpovídá tomu, co se tlačítko pokusí odeslat. Skutečně může odejít méně: ve zkušební době nejvýš 10 e-mailů denně, příjemce se mohl odhlásit přes jinou firmu, nebo e-mail selže. Aplikace to po odeslání píše už dnes, kromě jednotlivých selhání.
- Číslo počítá vrata, tlačítko v panelu e-maily. Klient s třemi vraty dostane jeden e-mail, takže 6 vrat může znamenat 3 připomínky.
- Některým zákazníkům se číslo po nasazení změní: přibudou vrata z příštího měsíce, ubudou ta bez e-mailu.

PRAVIDLA GOOGLE PLAY: cena a věta o objednání se v aplikaci nesmí ukázat. Proto jsou skryté, dokud play.js nepotvrdí prohlížeč. Když potvrzení nepřijde, neukážou se ani na webu, stejně jako dnes objednávka.

## Jak ověřit
BEZ VLASTNÍHO ÚČTU (telefon, náhled stavby v prohlížeči)
1. Na úvodu klepněte na „Vyzkoušet ukázku“.
2. V Termínech musí být číslo 6. Klepněte na „Odeslat připomínky“: SVJ Lipová 12 má 3 vrata, Autoservis Novotný 1 a Pekárna U Mlýna 2, dohromady 6. Tlačítko říká „Odeslat 3 připomínky“, protože každý klient dostane jeden e-mail.
3. Název a telefon firmy jsou v ukázce předvyplněné. Odešlete. Číslo se změní na 0. Dvořákovi bez e-mailu zůstanou v seznamu s odkazem „Zavolat“.
4. V Účtu musí karta předplatného ukázat „199 Kč za firmu a měsíc“ a větu s datem 7 dní před koncem zkušební doby. Karta „Objednat předplatné“ vidět není.
5. V Účtu přepněte na angličtinu. Cena i věta musí být anglicky.

S NOVÝM VLASTNÍM ÚČTEM (v ukázce se pruh zkušební doby nekreslí)
6. V Termínech klepněte v pruhu na „Předplatné“. Musí se otevřít Účet přímo na kartě předplatného s cenou. Pak klepněte na „Termíny“ a musíte se vrátit.

NA NOTEBOOKU (nástroje prohlížeče, F12)
7. V záložce Síť zvolte pomalé připojení. Vyplňte „Přidat vrata“ s novým klientem a dvakrát rychle klepněte na „Uložit vrata“. Tlačítko zešedne. Ve Vratech vyhledejte jméno klienta: pod hledáním musí být „1 klient · 1 vrata“.
8. Přepněte síť na offline a uložte další vrata. Objeví se hláška, tlačítko jde znovu použít a vyplněné údaje zůstaly.
9. Zablokujte adresu /api/firma, obnovte stránku s detailem vrat, kterým jde připomínka poslat, a klepněte na „Odeslat připomínku“. Musí se ukázat hláška, žádný formulář firmy. Po odblokování klepněte znovu a panel funguje; údaje firmy v Účtu jsou beze změny.

V APLIKACI Z GOOGLE PLAY
10. Účet ukazuje jen nákup přes Google Play, bez nové ceny a bez věty o objednání.

## Akceptační scénáře (CI je spustí proti API)
- Servisák A s vraty po termínu bez e-mailu klienta a s vraty na příští měsíc s e-mailem — otevře Termíny — vidí číslo shodné s počtem vrat, kterých se týká odeslání připomínek.
- Servisák A — odešle všechny připomínky — odejdou právě za tolik vrat, kolik ukazovalo číslo, a to pak klesne na nulu.
- Servisák A — pošle připomínku a zkusí ji pro týž termín poslat znovu — vidí, že odešla jen jednou.
- Zákazník ve zkušební době na webu — otevře Účet — vidí v kartě předplatného cenu z ceníku a den, od kterého půjde objednat, česky i anglicky.
- Servisák na pomalé síti — dvakrát rychle klepne na „Uložit vrata“ — uvidí v seznamu jen jednoho klienta a jedny vrata.
- Servisák B — otevře své Termíny, vrata a klienty — neuvidí nic z účtu A a cizí vrata nezmění.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._