# Specifikace — build 34

Jen textová úprava hotového Gatelogu, bez nových funkcí. Mění se titulek stránky pro vyhledávače, meta description (pole „popis“ v manifestu) a texty na úvodní obrazovce pro nepřihlášené: hlavní nadpis „Termíny servisu vrat hlídá za vás“, věta pod ním a dvě přednosti, česky i anglicky se slovy „gate service log“ a „inspection reminders“. Obrazovky, data, API, měření, přihlášení i ukázka zůstávají beze změny.

## Placená hodnota (proč přijde druhý nákup)
Platí se dál za to samé co dnes: firma ukládá vrata podle klientů a historii servisů, Gatelog hlídá roční prohlídky a posílá klientům připomínky. Data a roční cyklus připomínek s každým klientem rostou, a proto firma předplatné obnovuje (199 Kč za měsíc, 1 990 Kč za rok). Úprava jen pomáhá, aby tuhle hodnotu našli ve vyhledávači servisáci vrat.

## Design (obrazovky, navigace, stavy)
Návrhový systém v4 se nemění, žádný prvek se nepřidává ani nepřesouvá. Barva produktu zůstává podle stávajícího web/produkt.css, protože podnět ji nepotřebuje.

Změna se týká jen obrazovky Úvod (#obrazovka-prihlaseni, typ přehled, pro nepřihlášené). Hlavní akce zůstává „Poslat přihlašovací odkaz“, vedlejší „Vyzkoušet ukázku“. Pořadí obsahu: velký nadpis, jedna věta, výkres vrat s QR štítkem, tři přednosti, karta s cenou z web/cenik.json („199 Kč za firmu a měsíc“) a se zkušební dobou, vpravo formulář přihlášení. Rozložení na telefonu (jeden sloupec), tabletu a notebooku (.mrizka s7 + s5: vlevo nabídka, vpravo přihlášení) je beze změny. Stavy (načítání .kostra, chyba a potvrzení odeslání odkazu v #prihlaseni-zprava) zůstávají.

Nové texty (česky = anglicky, obsah stejný):
- <title>: „Gatelog – servisní kniha vrat a bran s připomínkami“. Návrh markeťáka se nemění; 51 znaků.
- uvod.titulek (viditelný hlavní nadpis úvodu): „Termíny servisu vrat hlídá za vás“ / „Gate service dates, tracked for you“.
- uvod.veta: „Servisní kniha vrat a bran: evidence podle klientů, roční prohlídky a připomínky klientům.“ / „A gate service log: gates by client, annual inspections and client reminders.“ (14 slov, limit je 20.)
- uvod.prednost1: nově „Evidence vrat podle klientů“ / „Every gate filed by client“. Dnešní znění by opakovalo nový nadpis.
- uvod.prednost2: „Připomínka prohlídky klientům jedním klepnutím“ / „Inspection reminders to clients in one tap“.
- uvod.prednost3 zůstává („QR štítek vede klienta zpět k vám“).
- Pole „popis“ v data-manifest.json (z něj vzniká meta description, og:description a JSON-LD): „Servisní kniha vrat a bran: evidence vrat podle klientů, hlídání ročních prohlídek, připomínky klientům a QR štítek na každých vratech. 30 dní zdarma.“ Asi 150 znaků. Návrh markeťáka je zesílený o úvodní klíčová slova „Servisní kniha vrat a bran“. Údaj 30 dní odpovídá web/cenik.json (zkusebni_dni: 30) i textu uvod.zkusebni.

Hlavička <h1>Gatelog</h1> se nemění. Je to záhlaví všech obrazovek včetně přihlášených (Termíny, Vrata, Účet), takže věta „Termíny servisu vrat hlídá za vás“ by tam působila jako nesmysl. Markeťákův „H1“ proto jde do viditelného hlavního nadpisu úvodní stránky (uvod.titulek). Ostatní obrazovky (Termíny, Vrata, detail vrat, Zápis servisu, Protokol, Účet) se nemění.

## Plán
1. web/index.html: v <title> přepsat jen text na „Gatelog – servisní kniha vrat a bran s připomínkami“. V #obrazovka-prihlaseni přepsat jen český text uvnitř prvků s data-t="uvod.titulek", "uvod.veta", "uvod.prednost1" a "uvod.prednost2" na nové české hodnoty. Atributy, třídy, skripty, formulář, data-navsteva a SVG zůstávají beze změny.
2. web/texty.js: v obou slovnících změnit jen HODNOTY klíčů uvod.titulek, uvod.veta, uvod.prednost1 a uvod.prednost2 (znění podle pole design). Klíče se nemění a žádný se nepřidává ani neodebírá, takže kontrola úplnosti slovníku zůstane čistá.
3. data-manifest.json: přepsat jen pole „popis“ (řádek 3) na nové znění. Jiná pole (aplikace.popis, aplikace.en, ukladame, pravni_vydani) se nemění. Meta description, og:description a JSON-LD v index.html přegeneruje stavba z manifestu (vykresli_seo.py), ručně se v bloku SEO needitují.
4. Před commitem porovnat „30 dní“ v popisu manifestu a v uvod.zkusebni (cs i en) s web/cenik.json → zkusebni_dni = 30.
5. SPEC.md a README: v nadpisu uvést číslo aktuální stavby, ne předchozí, a projít zbytek textu, jestli nemluví o jiném buildu. Do SPEC.md doplnit: cena (karta .vykres, data-cena="doporuceni") a formulář „Poslat přihlašovací odkaz“ jsou na obrazovce Úvod (#obrazovka-prihlaseni); nové zpracování osobních údajů ani nový příjemce nevzniká, takže se pravni_vydani nemění.
6. Ověřit text na úvodu: věta pod nadpisem do 20 slov, celá obrazovka do 50 slov vysvětlování. Na ?jazyk=en nesmí zůstat čeština.

## Soubory
- web/index.html (jen <title> a české texty prvků uvod.titulek, uvod.veta, uvod.prednost1, uvod.prednost2)
- web/texty.js (jen hodnoty stejných čtyř klíčů, cs i en)
- data-manifest.json (jen pole „popis“ → meta description přes vykresli_seo.py)
- SPEC.md (popis stavby, číslo aktuální stavby)

## Rizika
- Anglický <title> ani anglickou meta description udělat nejde. Stránka má jeden <title> a jednu description z českého pole „popis“. Přidat atribut data-t k <title>, data-t-content k meta nebo nové pole v manifestu je změna kódu nebo struktury, a ta je mimo povolený rozsah (kód ji zahodí). Anglická klíčová slova proto dostane jen viditelný úvod (?jazyk=en) a stávající anglický záznam aplikace.en.
- Počet dní zkušební doby je teď ve třech textech (popis v manifestu, uvod.zkusebni cs/en) a v cenik.json. Když SimteGen zkušební dobu změní, popis v manifestu začne lhát, proto je v kroku 4 porovnání.
- Odchylka od zadání: markeťák chtěl „H1 Termíny servisu vrat hlídá za vás“, ale technické <h1> na stránce je „Gatelog“ a zůstává. Pro vyhledávač je to slabší, změna ale nesmí rozbít hlavičku přihlášených obrazovek. Tuhle odchylku musí majitel vidět.
- Delší anglický nadpis se může na šířce 360 px zalomit do dvou řádků. To je v pořádku, vodorovně nic nepřeteče.

## Jak ověřit
Na telefonu otevřít gatelog.simtegen.com bez přihlášení. Úvod musí mít velký nadpis „Termíny servisu vrat hlídá za vás“, pod ním větu se „Servisní kniha vrat a bran…“, přednosti „Evidence vrat podle klientů“, „Připomínka prohlídky klientům jedním klepnutím“ a „QR štítek vede klienta zpět k vám“, kartu „199 Kč za firmu a měsíc“ s „Prvních 30 dní zdarma…“, pole pro e-mail s tlačítkem „Poslat přihlašovací odkaz“ a „Vyzkoušet ukázku“. Panel karty prohlížeče musí ukázat titulek „Gatelog – servisní kniha vrat a bran s připomínkami“. Ve zdrojovém kódu stránky musí meta description začínat „Servisní kniha vrat a bran: evidence vrat podle klientů…“.

Otevřít /?jazyk=en: nadpis „Gate service dates, tracked for you“, věta „A gate service log…“, přednost „Inspection reminders to clients in one tap“ a žádné české znaky. V nástrojích prohlížeče (Síť) ověřit, že při načtení úvodu odešel jeden POST /api/navsteva.

Pak se přihlásit odkazem a projít Termíny, Vrata, detail vrat a Účet: musí vypadat a fungovat stejně jako před změnou, hlavička dál ukazuje „Gatelog“.

## Akceptační scénáře (CI je spustí proti API)
- Nepřihlášený návštěvník otevře úvodní stránku a vidí nadpis „Termíny servisu vrat hlídá za vás“, cenu z ceníku, „Prvních 30 dní zdarma“ a formulář „Poslat přihlašovací odkaz“; stránka přitom jednou zavolá POST /api/navsteva.
- Nepřihlášený návštěvník otevře úvod s ?jazyk=en a vidí „Gate service dates, tracked for you“, větu „A gate service log…“ a „Inspection reminders to clients in one tap“, bez jediného českého znaku.
- Vyhledávač stáhne úvodní stránku a najde titulek „Gatelog – servisní kniha vrat a bran s připomínkami“ a meta description začínající „Servisní kniha vrat a bran: evidence vrat podle klientů“.
- Přihlášený účet A přidá vrata a zapíše servis jako dosud a na obrazovce Termíny vidí jejich příští prohlídku.
- Přihlášený účet B otevře obrazovku Vrata a neuvidí žádná vrata ani servisy účtu A.

_Schvaluje se přes ARGA (simtegen_approve_spec) nebo na mini PC._