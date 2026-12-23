# Specifikace — build 37

Dvě textové úpravy hotového Gatelogu, po recenzi doplněné o tři snáz dostupné úkony a kratší nápovědu (oddíl „Doplněno po nezávislé recenzi“ má před zbytkem textu přednost). Český název v obchodě bude „Gatelog: servisní kniha vrat“ a propíše se do souborů, které se z manifestu vykreslují. Souhlas spotřebitele u objednávky předplatného dostane doslovné znění od advokáta česky i anglicky, takže odkaz na § 1837 písm. l) z textů pro zákazníka zmizí. Uložená data, ceny ani právní dokumenty se nemění.

## Placená hodnota (proč přijde druhý nákup)
Platí se dál za evidenci vrat, historii servisů a hlídání ročních prohlídek s připomínkami klientům (199 Kč za firmu a měsíc, nebo 1 990 Kč za firmu a rok); historie i termíny přibývají s každým klientem, a proto firma předplatné obnovuje. Tato úprava hodnotu nemění, jen dává objednávce správný právní text.

## Design (obrazovky, navigace, stavy)
Návrhový systém v4 se nemění a žádný prvek nepřibývá ani se nepřesouvá.

BARVA: zůstává signální oranžová #a84300 podle výstražného majáku a pruhů na vratech. Podle web/produkt.css má na papíře #f6f4ef kontrast 5,5:1, v tmavém režimu se používá #f08a4b.

JEDINÁ DOTČENÁ OBRAZOVKA: Účet (#obrazovka-ucet, typ přehled), karta „Objednat předplatné“ (#objednavka-karta).
- Mění se jen text u zaškrtávátka #objednavka-souhlas. Zobrazí se až po zaškrtnutí „Objednávám jako spotřebitel (mimo podnikání)“ a není předem zaškrtnutý.
- Hlavní akce zůstává „Objednávka zavazující k platbě“ a celková cena je dál nad tlačítkem.
- V aplikaci z Google Play se karta dál neukazuje.

PŘESNÉ ZNĚNÍ ČESKY: „Výslovně žádám, aby placená služba začala před uplynutím 14denní lhůty pro odstoupení. Beru na vědomí, že při odstoupení v této lhůtě uhradím poměrnou část ceny a že poskytnutím služby v plném rozsahu právo na odstoupení zaniká (§ 1837 písm. a) občanského zákoníku).“

PŘESNÉ ZNĚNÍ ANGLICKY: „I expressly request that the paid service start before the 14-day withdrawal period ends. I understand that if I withdraw within this period I will pay a proportionate part of the price, and that the right to withdraw ends once the service has been fully provided (Section 1837(a) of the Czech Civil Code).“

ROZLOŽENÍ: text je asi o třetinu delší než dnes a zalomí se do více řádků v téže kartě. Na telefonu je karta v jednom sloupci, na tabletu a notebooku v levém sloupci .dva-sloupce. Text je popisek zaškrtávátka (<span> v .volba), takže do limitu 20 slov na větu ve vizualni_kontrola.py nespadá.

OSTATNÍ OBRAZOVKY BEZE ZMĚNY: Úvod s cenou a tlačítkem „Poslat přihlašovací odkaz“ (#obrazovka-prihlaseni), Termíny, Vrata, detail vrat, Zápis servisu a Protokol. Navigace má dál tři položky: Termíny, Vrata, Účet.

STAVY: prázdný, načítací, chybový i úspěšný stav zůstávají, včetně hlášek objednávky v #objednavka-zprava.

NÁZEV V OBCHODĚ: „Gatelog: servisní kniha vrat“ má 28 znaků, limit je 30. Anglický název „Gatelog: Gate Service Log“ už dvojtečku má a nemění se. Pod ikonou zůstává „Gatelog“.

## Plán
1. data-manifest.json: v sekci aplikace změnit jen hodnotu nazev z „Gatelog – servisní kniha vrat“ na „Gatelog: servisní kniha vrat“. Nic jiného v manifestu neměnit, ani aplikace.en, balicek a pravni_vydani.
2. Spustit python vykresli_aplikaci.py. Název se propíše do web/manifest.webmanifest, web/offline.html, play/zaznam.json a play/BEZPECNOST_DAT.md. Tyto soubory needitovat ručně. Zásady, podmínky, nápověda a blok SEO berou název z pole „produkt“ (Gatelog), takže se nezmění.
3. web/index.html: v prvku data-t="objednavka.souhlas" nahradit český text schváleným zněním z pole design, znak po znaku. Značky, id, třídy a atributy zůstávají.
4. web/texty.js: v obou slovnících změnit jen hodnotu klíče objednavka.souhlas na schválené české a anglické znění. Český text musí být shodný s index.html.
5. Ověřit hledáním ve web/, functions/ a napoveda.json, že „1837 písm. l“, „1837 l)“ ani „1837(l)“ není v žádném textu pro zákazníka. Dnes je jen ve třech řádcích, které mění kroky 3 a 4. Potvrzovací e-mail v functions/api/objednavka.js i podmínky už uvádějí písm. a), proto se na ně nesahá.
6. Ověřit, že „Gatelog – servisní kniha vrat“ jako název aplikace zmizel z manifestu i ze čtyř vykreslených souborů. Titulek stránky „Gatelog – servisní kniha vrat a bran s připomínkami“ zůstává. Je to text pro vyhledávače z buildu 34, ne název v obchodě.
7. uat/scenare.json: přidat jeden scénář pro nepřihlášeného. GET / a GET /texty.js musí obsahovat nové znění a nesmí obsahovat „§ 1837 písm. l)“ ani „1837(l)“. GET /manifest.webmanifest musí obsahovat „Gatelog: servisní kniha vrat“. Stávající scénáře neměnit.
8. SPEC.md přepsat na tuto stavbu. V README.md opravit číslo buildu v nadpisu (dnes tam je 32, i když poslední stavba byla 34) a v popisu objednávky „§ 1837 l“ na „§ 1837 písm. a)“. Číslo vzít z aktuální stavby.
9. Spustit kontroly: kontrola_manifestu.py (porovná i vykreslené soubory), kontrola_jazyku.py, uat_kontrola.py a vizualni_kontrola.py.

DATOVÝ MODEL: beze změny, žádná nová tabulka, pole, migrace ani retence. Souhlas se dál ukládá do objednavky (souhlas_zahajeni, souhlas_cas) a drží se do smazání účtu zákazníkem. Nevzniká nové zpracování údajů ani nový příjemce, takže se nevydává nová verze zásad ani podmínek.

## Doplněno po nezávislé recenzi
Recenzent našel tři úkony, které zákazník v aplikaci nenašel nebo nedokončil, a dlouhé texty nápovědy. Oprava jde nad zadání „nic jiného neměň“; znění souhlasu, ceny, data ani právní dokumenty se nemění.
- SOUHLAS K PŘEČTENÍ KDYKOLI: Účet → Předplatné → rozbalovací „Co při objednávce potvrdíte jako spotřebitel“ (#objednavka-nahled), se stejným zněním. Ukazuje se, když karta objednávky vidět není. Dřívější objednávka se neotevírá: zaplacená doba běží od potvrzení platby a zákazník by přišel o zbytek zkušební doby. V aplikaci z Google Play se neukáže (data-objednavka je teď na společném obalu #objednavka-obal).
- PŘIDAT NA PLOCHU: Účet → Nastavení → „Přidat na plochu“ (#plocha) s celým názvem „Gatelog: servisní kniha vrat“ a postupem. Kde to prohlížeč umí, je tam i tlačítko. V nainstalované aplikaci se blok neukáže.
- PŘIPOMÍNKA JEDNOMU KLIENTOVI: detail vrat → „Odeslat připomínku“ (#detail-pripomenout). Panel ukáže klienta a vrata, a když připomínku poslat nejde, řekne proč (už odešla a kdy, od kdy půjde, chybí e-mail, připomínky vypnuté, bez termínu). Hromadný panel na tuto cestu odkazuje. GET /api/vrata/:id proto vrací navíc pripomenuto a lze_poslat; žádná nová tabulka ani migrace.
- NÁPOVĚDA: napoveda.json přepsaný do krátkých kroků, česky i anglicky. web/napoveda.html vykreslí vykresli_napovedu.py.
- OBCHODNÍ PODMÍNKY: beze změny. Vykresluje je šablona ze znění od advokáta.

Navíc dotčené soubory: functions/api/vrata/[id].js, web/aplikace.js, napoveda.json, web/napoveda.html (vykreslí se), play/co_je_noveho.txt, uat/scenare.json (druhý nový scénář).

## Soubory
- data-manifest.json (jen aplikace.nazev)
- web/index.html (jen text prvku objednavka.souhlas)
- web/texty.js (jen hodnota objednavka.souhlas, česky a anglicky)
- web/manifest.webmanifest (vykreslí vykresli_aplikaci.py)
- web/offline.html (vykreslí vykresli_aplikaci.py)
- play/zaznam.json (vykreslí vykresli_aplikaci.py)
- play/BEZPECNOST_DAT.md (vykreslí vykresli_aplikaci.py)
- uat/scenare.json (jeden nový scénář, spouští ho uat_kontrola.py v CI)
- SPEC.md (popis této stavby)
- README.md (číslo buildu a odkaz na písm. a) v popisu objednávky)

## Rizika
- Název v Google Play se nezmění hned po nasazení webu. Nahraje ho až vydání aplikace a změnu záznamu kontroluje Google.
- Předplatné, které už v Google Play založené je, si ve svém názvu nechá starý tvar s pomlčkou. Vydání u něj mění jen cenu a chybějící jazyk. Přejmenovat ho lze ručně v Play Console.
- Starší objednávky spotřebitelů vznikly se starým textem souhlasu. Databáze ukládá jen to, že souhlas padl a kdy, ne jeho znění. Které znění platilo, se pozná podle času souhlasu a data nasazení této stavby. Platné podmínky i dnešní potvrzovací e-mail už uvádějí písm. a).
- Schválené znění se nesmí nijak vylepšovat. Odchylka mezi index.html a texty.js by ukázala jiný text, než schválil advokát, proto se obě místa porovnávají.
- „1837 l“ zůstane v komentáři migrace 0005_objednavky.sql a v nástrojích v .github/. Zákazník je nevidí, nasazená migrace se měnit nesmí a .github/ patří člověku.

## Jak ověřit
BEZ PŘIHLÁŠENÍ (stačí náhled stavby):
1. Na počítači otevřít úvodní stránku, zobrazit zdrojový kód a hledat „1837“. Musí se najít jen „§ 1837 písm. a)“ v novém souhlasu.
2. Otevřít /texty.js a hledat „1837“. Musí tam být jen „písm. a)“ a „1837(a)“.
3. Otevřít /manifest.webmanifest. Pole name musí být „Gatelog: servisní kniha vrat“ a short_name „Gatelog“.

NA TELEFONU V PROHLÍŽEČI (ne v aplikaci z Google Play):
1. Přihlásit se účtem, kterému zbývá nejvýš 7 dní zkušební doby, nejvýš 14 dní předplatného, nebo už vypršel. Jindy se karta objednávky neukazuje.
2. Otevřít Účet, kartu „Objednat předplatné“, a zaškrtnout „Objednávám jako spotřebitel (mimo podnikání)“.
3. Musí se objevit nezaškrtnuté políčko s textem „Výslovně žádám, aby placená služba začala…“, který končí „(§ 1837 písm. a) občanského zákoníku).“ Text nesmí přetékat do strany.
4. V Účtu přepnout jazyk na angličtinu. Text musí začínat „I expressly request…“ a odkazovat na „Section 1837(a)“.
5. Objednávku není nutné odeslat.

PO VYDÁNÍ APLIKACE: český záznam v Google Play musí mít název „Gatelog: servisní kniha vrat“, anglický zůstává „Gatelog: Gate Service Log“.

## Akceptační scénáře (CI je spustí proti API)
- Nepřihlášený návštěvník — načte úvodní stránku a soubor textů — najde v nich nový souhlas česky i anglicky s odkazem na § 1837 písm. a) a nikde odkaz na písm. l).
- Zákazník, který si aplikaci instaluje — načte její manifest — vidí název „Gatelog: servisní kniha vrat“ a pod ikonou „Gatelog“.
- Servisák A — přidá vrata a zapíše servis — v Termínech vidí jejich příští prohlídku s vypočteným termínem jako dosud.
- Servisák A — pošle klientovi připomínku a zkusí ji pro týž termín poslat znovu — vidí, že odešla jen jednou.
- Servisák B — otevře svá vrata, klienty a servisy — neuvidí nic z účtu A a cizí vrata nezmění.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._