# Google Play — co vyplnit v Play Console

GENEROVANÝ SOUBOR z data-manifest.json (`python vykresli_aplikaci.py`) — needituj ručně.
Kde je `<adresa>`, doplň adresu produktu (vlastní doména, nebo `<repo>.pages.dev`).

## 1. Hlavní záznam v obchodě (Main store listing)

Workflow Vydání ho nahrává sám, jakmile má servisní účet. Ručně jen poprvé, nebo bez něj:

- **Název aplikace:** Gatelog – servisní kniha vrat
- **Krátký popis:** Servisní kniha vrat a bran: termíny prohlídek, připomínky klientům, QR štítek
- **Kategorie:** Firmy (`BUSINESS`) — v Play Console: Nastavení obchodu
- **Kontaktní e-mail:** support@simtegen.com
- **Web:** `<adresa>`
- **Úplný popis:**

```
Gatelog je servisní kniha vrat a bran pro techniky a malé firmy, které montují a servisují garážová vrata, vjezdové brány, závory a pohony.

• Vrata evidujete podle klientů: druh, adresa, výrobce a model pohonu, výrobní číslo, rok montáže a interval prohlídek.
• Servis zapíšete přímo u vrat s kontrolními body, popisem závad a výsledkem. Protokol vytisknete nebo uložíte jako PDF.
• Aplikace hlídá termín příští prohlídky každých vrat a v Termínech ukáže, co je po termínu, tento a příští měsíc.
• Jedním klepnutím pošle klientům e-mailovou připomínku servisu podepsanou vaší firmou, s odkazem na odhlášení. Ve zkušebním období odejde nejvýš 10 připomínek denně, se zaplaceným předplatným 100; proti zneužití má služba navíc společný denní strop pro všechny účty.
• Ke každým vratům vytisknete QR štítek. Kdo ho naskenuje, uvidí servisní historii a kontakt na vaši firmu, nikdy údaje klienta.

Pro koho: živnostníci a firmy do pár lidí, které servisují vrata u domácností, společenství vlastníků a firem.

Jak se platí: prvních 30 dní zdarma, pak předplatné za firmu, měsíční nebo roční, přes Google Play.

Data jsou uložená v EU. Kdykoli si je stáhnete nebo smažete účet. Aplikace mluví česky i anglicky. Servisní záznam nenahrazuje revizi podle předpisů.
```

## 2. Zásady ochrany soukromí (Privacy policy)

`<adresa>/privacy.html`

## 3. Bezpečnost údajů (Data safety)

Vyplní se sama: workflow Vydání ji s každým vydáním posílá Googlu (`bezpecnost_dat.csv`). Níž je totéž ke kontrole.

1. *Shromažďuje nebo sdílí aplikace některý z požadovaných typů uživatelských údajů?* **Ano**
2. *Jsou všechny shromážděné údaje šifrovány při přenosu?* **Ano** (jen HTTPS)
3. *Poskytujete uživatelům způsob, jak požádat o smazání údajů?* **Ano** — v aplikaci Účet → Smazat účet a všechna data; popis na webu.
4. *Metoda vytvoření účtu:* **Uživatelské jméno a další ověření** (e-mail + jednorázový odkaz, bez hesla). Odkaz na smazání účtu: `<adresa>/smazani-uctu.html`

**Sdílení: u žádného typu Ne.** Cloudflare (hosting, databáze), Resend (e-maily) a GitHub (evidence hlášení, šifrovaně) zpracovávají údaje pro nás — Google je za sdílení nepočítá.
**Zpracování dočasné (ephemeral): Ne** — údaje se ukládají.

| Kategorie | Typ údajů | Shromažďováno | Povinné? | Účely | Odkud (manifest) |
|---|---|---|---|---|---|
| Osobní údaje (Personal info) | E-mailová adresa (Email address) | Ano | povinné | Funkce aplikace (App functionality), Správa účtu (Account management), Komunikace vývojáře (Developer communications), Prevence podvodů, zabezpečení a dodržování předpisů (Fraud prevention, security, and compliance) | uzivatele, prihlasovaci_odkazy, firma, klienti |
| Osobní údaje (Personal info) | Jméno (Name) | Ano | povinné | Funkce aplikace (App functionality), Správa účtu (Account management), Komunikace vývojáře (Developer communications) | objednavky, firma, klienti, servisy, odstoupeni |
| Osobní údaje (Personal info) | Adresa (Address) | Ano | povinné | Funkce aplikace (App functionality), Správa účtu (Account management) | objednavky, vrata |
| Osobní údaje (Personal info) | Telefonní číslo (Phone number) | Ano | povinné | Funkce aplikace (App functionality) | firma, klienti |
| Osobní údaje (Personal info) | ID uživatelů (User IDs) | Ano | povinné | Funkce aplikace (App functionality), Správa účtu (Account management), Komunikace vývojáře (Developer communications), Prevence podvodů, zabezpečení a dodržování předpisů (Fraud prevention, security, and compliance) | relace, zkusebni_doba, upominky, ukazkova_data, odstoupeni |
| Osobní údaje (Personal info) | Jiné informace (Other info) | Ano | povinné | Funkce aplikace (App functionality) | servisy, pripominky_servisu, odhlasovaci_odkazy |
| Finanční údaje (Financial info) | Historie nákupů (Purchase history) | Ano | povinné | Funkce aplikace (App functionality), Správa účtu (Account management) | predplatne, platby, objednavky, play_nakupy |
| Zprávy (Messages) | Jiné zprávy v aplikaci (Other in-app messages) | Ano | volitelné | Funkce aplikace (App functionality), Komunikace vývojáře (Developer communications) | hlaseni, hlášení chyb (tlačítko Nahlásit chybu) |
| Aktivita v aplikaci (App activity) | Interakce s aplikací (App interactions) | Ano | volitelné | Analýza (Analytics) | zdroj příchodu (odkaz z kampaně), důvody, proč zákazníci nepokračují (souhrnně, bez vazby na osobu) |
| Informace o aplikaci a výkonu (App info and performance) | Diagnostika (Diagnostics) | Ano | povinné | Funkce aplikace (App functionality), Komunikace vývojáře (Developer communications), Analýza (Analytics) | hlášení chyb (tlačítko Nahlásit chybu), počty chyb aplikace (souhrnně, bez vazby na osobu) |

## 4. Obsah aplikace — ostatní prohlášení (App content)

Reklamy, cílové publikum, státní aplikaci, finanční funkce, zdraví, inzertní ID a dotazník hodnocení obsahu (IARC) vyplň podle `obchod/PRVNI_VYDANI.md` z artefaktu workflow Vydání (strojově `obchod/play_console.json`). Odpovědi tam vznikají z konkrétního sestavení (jestli aplikace prodává předplatné přes Google Play — pak je nákup digitálního zboží **Ano**, jestli balíček žádá inzertní ID, jakou má kategorii), proto se tady neopakují.
- **Přístup k aplikaci (App access):** Všechny funkce nebo jejich část jsou omezené → Přidat pokyny. Název: `Ukázka`; uživatelské jméno a heslo nevyplňuj; do „Další informace“ vlož:

```
No login credentials are needed. On the start screen tap "Vyzkoušet ukázku" (Try the demo): the app creates a temporary account with sample data and all paid features unlocked; it is deleted after 24 hours. Sign-in for real customers is by a one-time link sent to their e-mail (no password). Purchases are disabled in the demo account; the subscription offer and its terms are shown there.
```
