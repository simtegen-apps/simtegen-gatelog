# Specifikace — build 33

Jednořádková oprava v hotovém Gatelogu: ve web/index.html:90 se hodnota atributů data-cena a data-cena-jednotka změní z „mesic“ na „doporuceni“. Tuto položku web/cenik.json opravdu má, takže úvodní stránka místo „Ceník sdělí provozovatel.“ ukáže schválenou cenu „199 Kč za firmu a měsíc“ (v angličtině „per company per month“, v zahraničí v EUR/USD podle ceníku). Nic jiného se v aplikaci nemění.

## Placená hodnota (proč přijde druhý nákup)
Platí se za evidenci vrat, historii servisů, termíny ročních prohlídek a připomínky klientům. S každým zákazníkem jich přibývá a bez předplatného by o ně servisák přišel, proto platí znovu. Tahle oprava jen ukáže návštěvníkovi úvodu skutečnou cenu 199 Kč měsíčně místo prázdné věty, a odstraní tak důvod, proč odešel bez registrace.

## Design (obrazovky, navigace, stavy)
Beze změny. Platí návrhový systém v3 „Papír a výkres“ (web/styl.css, web/produkt.css, DESIGN.md), barva produktu, obrazovky, navigace i rozložení na telefonu, tabletu a notebooku tak, jak jsou v buildu 32. Mění se jen text uvnitř existující karty .karta.vykres > strong.titulek-cena na úvodní obrazovce. Stavy úvodní ceny:
- Načítání: do příchodu cenik.json zůstává záložní věta „Ceník sdělí provozovatel.“ (data-t="uvod.cena_neni").
- Úspěch: „199 Kč za firmu a měsíc“, kreslí ji SimteGen.vykresliCeny ze simtegen.js.
- Chyba (cenik.json se nenačte): zůstává záložní věta, nic se nerozbije.
Přepnutí jazyka stránku znovu načte (nastavJazyk → location.replace), takže překlad cenu nepřepíše. Přihlašovací formulář, tlačítko „Vyzkoušet ukázku“ i věta o 30 dnech zdarma zůstávají, jak jsou.

## Plán
1. web/index.html, řádek 90: na span s atributem data-cena změnit data-cena="mesic" na data-cena="doporuceni". Na span s atributem data-cena-jednotka změnit data-cena-jednotka="mesic" na data-cena-jednotka="doporuceni". Atribut data-t="uvod.cena_neni" a záložní text ponechat jako stav pro načítání a chybu.
2. Nic dalšího v kódu neměnit (výslovný pokyn majitele). Mimo rozsah zůstává:
   - web/aplikace.js:1188 hledá položku id „mesic“, ale díky záloze c.polozky[0] už dnes správně bere „doporuceni“ (199 Kč), objednávka funguje;
   - DESIGN.md:389 je obecný vzor šablony;
   - web/cenik.json, texty.js, manifest a migrace se nemění.
3. SPEC.md: nadpis „# Specifikace — build 33“ a krátká sekce s touto opravou (příčina, změna, ověření). README.md: nadpis na „build 33“. Pak projít oba texty, jestli jinde nemluví o jiném buildu jako o aktuálním.
4. play/co_je_noveho.txt přepsat (pravidlo stavby; česky, vykat, do 500 znaků, bez interních názvů), např.: „Na úvodní stránce teď uvidíte cenu předplatného: 199 Kč za firmu a měsíc, prvních 30 dní zdarma a bez karty. Aplikace jinak funguje stejně jako dosud.“ Počet 30 dní ověřit proti web/cenik.json (zkusebni_dni: 30).
5. Commit na větvi build/gatelog-6 se zprávou „build 33: cena na úvodu z položky doporuceni“. Na .github/ se nesahá.

## Soubory
- web/index.html (řádek 90: data-cena a data-cena-jednotka → doporuceni; stránku načítá prohlížeč, cenu do ní kreslí web/simtegen.js podle web/cenik.json)
- SPEC.md (nadpis build 33 a záznam opravy)
- README.md (číslo buildu v nadpisu)
- play/co_je_noveho.txt (text novinky pro Google Play)

## Rizika
- Minimální riziko, mění se jen hodnota dvou atributů.
- Pokud CI nebo vykresli_aplikaci.py porovnává index.html s generátorem, je třeba ověřit, že generátor vkládá jen odkazy (manifest, service worker) a řádek s cenou nepřepisuje.
- Service worker může u nainstalované aplikace držet starý index.html z cache; nová cena se ukáže po aktualizaci SW nebo při příštím spuštění.
- Pokud majitel v ceníku později přejmenuje id položky „doporuceni“, úvod znovu spadne na záložní větu; vazbu na id je dobré poznamenat ve SPEC.md.
- Záměrně neopravujeme web/aplikace.js:1188 (hledá „mesic“ se záložní hodnotou), protože funguje a majitel zakázal jiné změny.

## Jak ověřit
1. Na telefonu otevřít úvodní stránku Gatelogu odhlášený v anonymním okně. V kartě pod třemi přínosy musí být „199 Kč za firmu a měsíc“, ne „Ceník sdělí provozovatel.“
2. Přepnout jazyk na English: musí se ukázat cena s „per company per month“. Z IP mimo Česko se má ukázat 7,90 € nebo 8,90 $ podle země.
3. V DevTools zablokovat cenik.json: musí zůstat záložní věta a stránka musí jít dál použít.
4. Ověřit, že přihlašovací formulář, „Vyzkoušet ukázku“ a věta „Prvních 30 dní zdarma…“ jsou beze změny.
5. Přihlásit se a v kartě předplatného zkontrolovat, že objednávka pořád počítá 199 Kč × počet měsíců.

## Jak je to postavené (build 33)
- Příčina: `web/index.html` žádal o cenu položku `mesic`, kterou `web/cenik.json` nemá (má `doporuceni` a `varianta-1`), takže `vykresliCeny` v `simtegen.js` nechal záložní větu.
- Změna: oba atributy na úvodu (`data-cena`, `data-cena-jednotka`) mají hodnotu `doporuceni`. Úvod je tím svázaný s id položky v ceníku: kdo id v `cenik.json` přejmenuje, musí ho změnit i v `index.html`.
- Zkušební doba 30 dní na úvodu i v novince pro Google Play sedí s `zkusebni_dni: 30` v `web/cenik.json`.
- Na výhradu právníka: `data-manifest.json` u `objednavky` a u služby GitHub nově říká, co se o objednávce předává přes GitHub. Podle `functions/api/objednavka.js` (`zrcadliDoIssue`) jde jen o číslo objednávky, počet měsíců a variantu, nešifrovaně a bez fakturačních údajů, jména, e-mailu a odkazu na účet. Do položky jsem doplnil i sloupec `issue_cislo` a anglické znění (`en`, `ucel_en`). Kód se nemění; zásady přegeneruje `vykresli_zasady.py`.
- Druhá výhrada právníka:
  - **Záznam o objednávce na GitHub:** zásady ho popisují až ve verzi 2.9, účinné od 23. 1. 2027. `zrcadliDoIssue` v `functions/api/objednavka.js` ho proto do té doby neodešle (`ZRCADLO_OD`). Objednávku firma do té doby fakturuje podle e-mailu, který o ní dostává provozovatel. `pravni_vydani` patří firmě, a tak jsem ho neměnil.
  - **Limit připomínek** (`functions/api/pripominky.js`): na účet 10 e-mailů denně ve zkušebním období a 100 se zaplaceným předplatným; proti zneužití navíc společné denní stropy služby (200 pro všechny zkušební účty, 1000 pro placené). Uvádí ho nápověda a nově i popis v Google Play, česky i anglicky. Podmínky (čl. 3) a `cenik.json` generuje, resp. píše SimteGen. Pro limity produktu v nich chybí místo, takže je musí doplnit firma nebo majitel.
  - **Novinka v Google Play** (`play/co_je_noveho.txt`) už neuvádí webovou cenu 199 Kč, jen že cenu z Google Play uvidíte před nákupem.
- Akceptační scénáře: cena se na úvodu kreslí až v prohlížeči. Nový scénář v `uat/scenare.json` proto bez přihlášení ověří, že `GET /` žádá položku `doporuceni` (a ne `mesic`) a že `GET /cenik.json` ji má za 199 Kč s jednotkou česky i anglicky. Oddělení účtů A/B, přihlášení a objednávku pokrývají stávající scénáře. Samotné vykreslení ceny ověří vizuální kontrola a kroky 1–3 v „Jak ověřit“.

## Akceptační scénáře (CI je spustí proti API)
- Nepřihlášený návštěvník — otevře úvodní stránku Gatelogu — vidí v kartě s cenou „199 Kč za firmu a měsíc“ a ne větu „Ceník sdělí provozovatel.“
- Nepřihlášený návštěvník s angličtinou — otevře úvodní stránku — vidí cenu s jednotkou „per company per month“ ze schváleného ceníku.
- Nepřihlášený návštěvník — na úvodní stránce zadá e-mail a odešle formulář — dostane potvrzení o odeslání přihlašovacího odkazu stejně jako dosud.
- Přihlášený zákazník účtu A — otevře přehled vrat — vidí svá vrata a termíny beze změny, zatímco účet B neuvidí žádná vrata ani servisy účtu A.
- Přihlášený zákazník ve zkušební době — otevře kartu předplatného a zvolí 12 měsíců — vidí celkovou cenu 2 388 Kč (12 × 199 Kč) jako dosud.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._