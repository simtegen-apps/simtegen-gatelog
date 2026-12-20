# Specifikace — build 26

Do běžícího Gatelogu přibude veřejná stránka web/kontakt.html „Kontakt a nahlášení obsahu“. Ukáže e-mail kontaktního místa SimteGen, vzatý z kontakt_email v data-manifest.json, a jazyky komunikace (čeština, angličtina). Je na ní i formulář „Nahlásit nezákonný obsah“ s poli: odkaz nebo ID záznamu, zdůvodnění, jméno, e-mail a prohlášení o dobré víře. Odkaz na stránku přibude do Účtu v sekci Nastavení, do patičky aplikace a na veřejný QR štítek; ze štítku se adresa štítku rovnou předvyplní. Formulář nic neukládá a server nic neposílá. Oznámení složí do e-mailu oznamovatele adresovaného na kontaktní e-mail a na obrazovce ukáže potvrzení se shrnutím. Automatické odeslání ze serveru a potvrzovací e-mail oznamovateli šablona produktu nedovolí a vyžadují změnu zásad, proto jsou ve vynechano.

## Placená hodnota (proč přijde druhý nákup)
Placená hodnota se nemění: servisák platí za to, že mu Gatelog hlídá termíny ročních prohlídek a jedním klepnutím pošle klientům připomínky, z nichž mohou být zakázky. Druhý nákup nese evidence vrat a historie servisů, které rostou, a roční cyklus prohlídek. Tahle změna je povinná kontaktní a oznamovací cesta k obsahu, který je přes QR štítek veřejně vidět. Chrání provoz placeného produktu, novou placenou funkcí ale není.

## Design (obrazovky, navigace, stavy)
BARVA: beze změny, #a84300 (signální oranžová majáku vrat), kontrast 5,5:1 na papíru #f6f4ef; v tmavém režimu #f08a4b. Nová stránka má být součástí téhož produktu, ne nový motiv. produkt.css se nemění.

OBRAZOVKY:
1) Kontakt a nahlášení obsahu (nová stránka web/kontakt.html, veřejná, bez přihlášení a bez menu, stejná kostra jako stitek.html). TYP: přehled se dvěma sekcemi, bez čísel; nástroj to není, nic se tu nekreslí.
   • Sekce „Kontakt“: řádek „E-mail“ s adresou jako odkazem mailto: a řádek „Jazyky komunikace“ s textem „čeština, angličtina“ (v angličtině „Czech, English“).
   • Sekce „Nahlásit nezákonný obsah“: formulář z .pole s popiskem nad polem. Pole: „Odkaz nebo ID záznamu“ (text, povinné, max 300 znaků), „Zdůvodnění“ (textarea, povinné, 20–1500 znaků, limit kvůli délce odkazu mailto), „Jméno“ (povinné, max 120), „E-mail“ (type=email, povinné). Pod nimi zaškrtávátko .volba „Prohlašuji v dobré víře, že údaje v oznámení jsou přesné a úplné.“ (povinné).
   • HLAVNÍ AKCE: jediné plné tlačítko „Odeslat oznámení“ na konci formuláře, v toku stránky (stránka nemá spodní menu).
   • Úspěch: formulář nahradí .hlaska.uspech „Oznámení je připravené ve vašem e-mailu. Odešlete ho; přijetí potvrdíme odpovědí.“ Pod ní je shrnutí oznámení (řádky .radek) a dvě vedlejší tlačítka: „Zkopírovat oznámení“ pro zařízení bez e-mailové aplikace a „Nové oznámení“.
   • Načítání: dokud se nenačte kontaktní e-mail, je místo řádku s ním .kostra a „Odeslat oznámení“ je neaktivní.
   • Chyba načtení e-mailu: .hlaska.chyba „Kontaktní e-mail se nepodařilo načíst. Zkontrolujte připojení a zkuste znovu.“ a vedlejší tlačítko „Zkusit znovu“.
   • Chyba pole: .pole.chybne s větou, co doplnit (např. „Napište, o jaký záznam jde.“).
   • Prázdný stav: prázdný formulář je výchozí stav; ze štítku je pole záznamu předvyplněné.
   • Patička: „Zásady zpracování údajů“ a „Nahlásit chybu“; CI chce Nahlásit chybu na každé obrazovce.
   • Rozložení: na telefonu jeden sloupec, Kontakt nahoře a formulář pod ním. Na tabletu (820 px) a notebooku (1440 px) .mrizka: Kontakt v .s4 vlevo jako úzký sloupec, formulář v .s8 vpravo. Na notebooku obsah do 1200 px. Nic se jen neroztáhne z telefonu.
   • Texty: nejvýš 50 slov vysvětlování, věta nejvýš 20 slov; česky s vykáním a anglicky z web/texty.js.
2) Účet (stávající, typ přehled). Do sekce „Nastavení“ pod přepínač jazyka přibude jeden řádek-odkaz „Kontakt a nahlášení obsahu“ → kontakt.html. Hlavní akce ani zbytek obrazovky se nemění.
3) Patička aplikace (index.html, ukazuje se jen na úvodu a v Účtu podle DESIGN.md). Za „Odstoupení od smlouvy“ přibude odkaz „Kontakt a nahlášení obsahu“, ve stejném řádku drobným písmem.
4) Veřejný štítek /stitek?k=KOD (stávající, typ přehled). Do patičky přibude odkaz „Kontakt a nahlášení obsahu“ na kontakt.html?zaznam=<adresa tohoto štítku>. Stav načítání, prázdný stav, chyba ani hlavní akce „Zavolat servis“ se nemění.

NAVIGACE: beze změny, Termíny · Vrata · Účet (3 položky). Ke kontaktu vedou 2 klepnutí z aplikace (Účet → odkaz) a 1 klepnutí ze štítku nebo z patičky. Hlavní hodnota (Termíny → Odeslat připomínky) zůstává na 1–2 klepnutí.

## Plán
1. web/kontakt.html: nová stránka podle kostry stitek.html: styl.css, produkt.css, simtegen.js, texty.js, meta application-name Gatelog, simtegen-verze, simtegen-jazyky „cs en“, robots noindex jako štítek. Obsahuje sekce Kontakt a Nahlásit nezákonný obsah, stavy (.kostra, .hlaska.chyba, .hlaska.uspech) a patičku se Zásadami a .nahlasit-chybu. Všechny texty jdou přes data-t, žádná barva v HTML.
2. web/kontakt.js (načte ho kontakt.html přes defer):
   a) Kontaktní e-mail vezme z konfigurace firmy: fetch('/', {cache:'no-cache'}) → DOMParser → script[type="application/ld+json"] → provider.email. Ten blok generuje vykresli_seo.py z kontakt_email v data-manifest.json. Adresa se ověří tvarem, nikde v kódu ani v texty.js není natvrdo. Při chybě se ukáže chybový stav a „Zkusit znovu“.
   b) Parametr ?zaznam předvyplní pole záznamu. Vkládá se jen přes .value a textContent, nikdy přes innerHTML; hodnota se ořízne na 300 znaků.
   c) Odeslání: preventDefault a ověření polí (HTML required/pattern a hláška .pole.chybne). Pak se složí předmět „Oznámení nezákonného obsahu — Gatelog“ a tělo se všemi poli, plným zněním prohlášení a datem (SimteGen.datum) v jazyce stránky. Výsledek otevře location.href = 'mailto:'+adresa+'?subject=…&body=…' (encodeURIComponent; nejde o odeslání formuláře, takže to CSP form-action nebrzdí). Pak se ukáže úspěch se shrnutím.
   d) „Zkopírovat oznámení“ zkopíruje text přes navigator.clipboard, jinak text označí. „Nové oznámení“ formulář vyprázdní.
   Nic se neukládá do localStorage ani na server, nevolá se žádné /api.
3. web/texty.js: klíče kontakt.* (nadpisy, popisky polí, prohlášení, tlačítka, hlášky, „čeština, angličtina“ / „Czech, English“) plus paticka.kontakt a ucet.kontakt, vždy česky i anglicky se stejnými {proměnnými}.
4. web/index.html: v patičce #paticka odkaz `<a href="kontakt.html" data-t="paticka.kontakt">`. V Účtu v sekci Nastavení řádek-odkaz s data-t="ucet.kontakt". Nic jiného (formulář přihlášení, volání /api/navsteva i obnov() zůstávají).
5. web/stitek.html + web/stitek.js: odkaz v patičce, href doplní stitek.js na kontakt.html?zaznam=encodeURIComponent(location.href). Logika štítku se nemění.
6. data-manifest.json, migrace, functions/ a zásady: BEZ ZMĚNY. Nová tabulka, pole, veřejné API ani externí volání nepřibývá.
7. uat/scenare.json: přidat scénář „nikdo“: GET /kontakt.html → 200, obsahuje „Nahlásit nezákonný obsah“; GET / → 200, obsahuje adresu z kontakt_email. Stávající scénáře se nechají beze změny.
8. SPEC.md a README.md: v nadpisu číslo aktuální stavby (build 26). Přidat sekci „Kontakt a nahlášení obsahu“ a odchylku „oznámení odchází e-mailem oznamovatele, ne serverem; automatické potvrzení čeká na rozhodnutí majitele“. Projít text, jestli nezmiňuje jiný build.
9. Spustit kontrola_jazyku.py, vizualni_kontrola.py (360/390/820/1180/1440, světle i tmavě, ?jazyk=en), bezpecnostni_kontrola.py, kontrola_manifestu.py a uat_kontrola.py.

## Soubory
- web/kontakt.html (nová; otevře ji odkaz z Účtu/Nastavení, z patičky index.html a ze štítku)
- web/kontakt.js (nový; načítá ho kontakt.html přes <script defer>)
- web/texty.js
- web/index.html
- web/stitek.html
- web/stitek.js
- uat/scenare.json
- SPEC.md
- README.md

## Rizika
1) Bez e-mailové aplikace (počítač bez nastaveného klienta) se po kliknutí nic neotevře. Proto obrazovka úspěchu vždy ukáže adresu, shrnutí a „Zkopírovat oznámení“; text nesmí tvrdit, že je oznámení odeslané nebo přijaté, jen připravené.
2) Odkaz mailto má omezenou délku: zdůvodnění je proto omezené na 1500 znaků a záznam na 300.
3) E-mail se čte z bloku JSON-LD v index.html (vykresli_seo.py). Když se jeho tvar změní, stránka ukáže chybový stav, ne starou adresu. Scénář UAT „GET / obsahuje kontakt“ to zachytí.
4) Potvrzení přijetí posílá podpora ručně odpovědí. Dokud majitel nerozhodne o automatickém potvrzení (vynechano), musí to vědět podpora na support@simtegen.com.
5) Limit 50 slov na obrazovce: prohlášení o dobré víře a hlášky je třeba psát úsporně.
6) Odkaz ze štítku nese v parametru kód štítku. Stránka ho jen zobrazí v poli (textContent/value), neposílá ho nikam kromě e-mailu, který oznamovatel sám odešle.

## Jak ověřit
Na telefonu (390 px) otevřít náhled větve:
1) Naskenovat nebo otevřít /stitek?k=KOD z ukázkových dat → v patičce „Kontakt a nahlášení obsahu“ → stránka ukáže e-mail kontaktního místa (shodný s kontakt_email v manifestu) a „čeština, angličtina“; pole záznamu obsahuje adresu štítku.
2) Bez vyplnění klepnout na „Odeslat oznámení“ → u polí hlášky, co doplnit; bez zaškrtnutého prohlášení se nic neodešle.
3) Vyplnit vše a odeslat → otevře se e-mailová aplikace s adresou kontaktního místa, předmětem a všemi poli v těle. V aplikaci se ukáže potvrzení se shrnutím; „Zkopírovat oznámení“ vloží celý text do schránky.
4) Přihlásit se → Účet → Nastavení → „Kontakt a nahlášení obsahu“ otevře stránku. Totéž v patičce úvodu.
5) Přepnout na English (?jazyk=en) → celá stránka anglicky, bez české diakritiky.
6) Tablet 820 px a notebook 1440 px: Kontakt v úzkém sloupci vlevo, formulář vpravo, nic nepřetéká.
7) Vypnout síť a obnovit → chybová hláška a „Zkusit znovu“, po zapnutí sítě se e-mail načte.
8) CI: všechny kontroly zelené, data-manifest.json a zasady.html beze změny v diffu.

## Akceptační scénáře (CI je spustí proti API)
- Nepřihlášený návštěvník — otevře z patičky QR štítku vrat účtu A odkaz „Kontakt a nahlášení obsahu“ — musí vidět e-mail kontaktního místa z kontakt_email v manifestu, jazyky „čeština, angličtina“ a formulář „Nahlásit nezákonný obsah“ s předvyplněnou adresou štítku, ale žádné jméno ani e-mail klienta.
- Oznamovatel — vyplní záznam, zdůvodnění, jméno, e-mail, zaškrtne prohlášení o dobré víře a klepne na „Odeslat oznámení“ — musí se mu otevřít e-mail na kontaktní adresu se všemi údaji a v aplikaci potvrzení se shrnutím a tlačítkem „Zkopírovat oznámení“.
- Servisák A — v Účtu v sekci Nastavení klepne na „Kontakt a nahlášení obsahu“ — musí se otevřít stejná stránka a jeho Termíny s tlačítkem „Odeslat připomínky“ i odeslání připomínek fungují dál beze změny.
- Servisák A — zapíše servis před 340 dny — v GET /api/terminy musí vidět vrata k připomenutí s vypočteným termínem (placená hodnota se změnou nerozbila).
- Účet B — po přidání kontaktní stránky si vyžádá vrata, klienty a servisy účtu A — musí dostat jen svá data a u cizích id 404; kontaktní stránka nevrací žádná data žádného účtu.

## Jak je to postavené (build 26) — odchylky k potvrzení majitelem

1. **Oznámení odchází e-mailem oznamovatele, ne serverem; automatické potvrzení přijetí
   čeká na rozhodnutí majitele** (viz „vynechano“). Přijetí zatím potvrzuje podpora
   odpovědí z kontaktní adresy. Evidence oznámení v databázi není.
2. **Scénář UAT** volá `GET /kontakt` a `GET /stitek` (bez `.html`): CI nesleduje
   přesměrování a Pages `.html` přesměrovává. U `GET /` neověřuje konkrétní adresu,
   ale tvar JSON-LD (`"provider"`, `"email":"`), ze kterého ji stránka čte. Změna
   `kontakt_email` v manifestu tak scénář nerozbije, změna tvaru bloku ano.
3. **Shrnutí oznámení** má inline `overflow-wrap: anywhere` (bez barvy): dlouhý odkaz
   by jinak na telefonu přetekl vodorovně a `styl.css` se v produktu nemění.
4. **Nápověda:** nová častá otázka „Kde nahlásím nezákonný obsah…“ (česky i anglicky).

## Výhrady právníka k recenzi build 26 — mimo tuto stavbu, vráceno firmě

Týkají se šablony (odstoupení od smlouvy, migrace 0980), razítka `pravni_vydani`
(zapisuje firma) a generovaných zásad a podmínek (`vykresli_zasady.py`). Podnět
této stavby na zásady, platby ani odstoupení sahat nesmí, proto zde jen ověření:

1. **Úložiště v prohlížeči — v kódu sedí, výhrada vychází z chybného čtení.** Klíč není
   `data-koncept:servis` (to je atribut formuláře), ale `sg-koncept:<otisk účtu>:<cesta>:servis`
   (`web/simtegen.js`, `klicKonceptu`). Zásady ho uvádějí jako `sg-koncept:…:…:servis`.
   `sg-koncept-ucet` kód zapisuje (`KONCEPT_UCET` v `web/simtegen.js`). Beze změny.
2. **Odstoupení a hlášení.** `functions/api/odstoupeni.js` (šablona) zakládá hlášení
   s větou, kterou píše kód, **bez jména a bez slov zákazníka** (`textHlaseni`). Jméno jde
   jen do e-mailů s potvrzením, takže tvrzení v manifestu platí. Zásady už uvádějí, že
   hlášení třídí AI a že právní věci včetně odstoupení vyřizuje člověk. Popis položky
   `odstoupeni` ale vazbu na hlášení (GitHub šifrovaně, třídění AI) nezmiňuje. Doplnění
   je změna zásad a položky šablony a patří do šablony (`kontroly_ze_sablony` / generátor),
   ne do produktu.
3. **Účinnost zásad 2.6 až od 22. 1. 2027 při funkci odstoupení od 15. 12. 2026.**
   `pravni_vydani` zapisuje firma a stavitel ho needituje. Rozhodnutí o rozdělení
   vydání (informační část od zveřejnění, podstatné změny se lhůtou) patří firmě.
4. **Podmínky čl. 4: „do 14 dnů ode dne jejího uzavření“.** Kód nabízí tlačítko 14 dní
   (+1 den rezervy) **od objednávky předplatného** (`objednavky.vytvoreno`, `OKNO`
   v `odstoupeni.js`), ne od založení účtu. Znění podmínek CZ/EN generuje šablona.
   Upřesnění „u placeného předplatného ode dne objednávky“ musí doplnit šablona.

**Vráceno podruhé se stejnými výhradami (15. 12. 2026) — v produktu je opravit nejde, potřebují
rozhodnutí firmy nebo majitele.** Konkrétně:

- K bodu 1: nic. `kontrola_manifestu.py` sama vyžaduje název `sg-koncept:servis`
  („skutečný klíč konceptu“) a `vykresli_zasady.py` z něj píše `sg-koncept:…:…:servis`
  a `sg-koncept-ucet`. Extrakce recenzenta čte atribut `data-koncept`, ne klíč v localStorage.
  Opravit je potřeba extrakci recenzenta.
- K bodu 2 (šablona): v položce `odstoupeni` šablony doplnit do `ucel` CZ/EN např. „…; firmě
  odejde hlášení s větou, kterou píše aplikace (bez jména a bez textu prohlášení), šifrovaně
  přes GitHub, roztřídí ho AI a vyřídí člověk“. Pak přegenerovat zásady všech produktů.
- K bodu 3 (firma): v `pravni_vydani.zasady` vydat informační část (řádek `odstoupeni`,
  rozšířený účel Resend a `upominky`) s `od_zverejneni: true` od 15. 12. 2026, nebo
  tlačítko odstoupení zapnout až s účinností zásad 22. 1. 2027.
- K bodu 4 (šablona, `vykresli_zasady.py`, čl. 4 CZ/EN): „u placeného předplatného do 14 dnů
  ode dne jeho objednání (uzavření smlouvy za úplatu)“. Kód už to tak dělá.

**Vráceno potřetí beze změny (16. 12. 2026) — eskalace na firmu a majitele.** Stav souborů je
stejný jako výše (manifest `sg-koncept:servis`, `pravni_vydani.zasady.od` 2027-01-22, čl. 4
podmínek „ode dne jejího uzavření“). Stavba výhrady opravit nemůže, aniž by porušila podnět
(zásady, platby a odstoupení beze změny) nebo pravidla šablony (`pravni_vydani` a generované
právní texty needitovat, `odstoupeni.js` neupravovat). Další vrácení téže práce stavbě nic nezmění.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._