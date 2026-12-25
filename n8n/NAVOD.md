# Cashflow – n8n workflow: návod na nastavenie

## Čo je v novom workflow

```
Telegram Trigger (zatiaľ vypnutý) ─► Normalizovať vstup (Telegram) ─┐
Webhook /cashflow/zaznam ─┐                                         ├─► Načítať používateľov ─► Nájsť používateľa
Webhook /cashflow/prehlad ┴─► Google – overiť prihlásenie ─► Normalizovať vstup (App) ─┘
        │
        ├─ neznámy / neprihlásený ─► odpoveď „nie si zaregistrovaný“
        ├─ prehľad ─► načíta Výdavky, Príjmy, Súhrn účtov ─► vráti JSON pre appku
        └─ záznam  ─► tvoj pôvodný workflow (bloček, príkazy, presuny, plánovanie…)
                         └─► Odpoveď – kam? ─► appka (Respond to Webhook) / Telegram
```

* Každý Google Sheets uzol zapisuje do hárku **toho používateľa, ktorý píše** (stĺpec `sheet_id` v tabuľke Používatelia).
* Zoznam účtov pre AI sa berie z tabuľky Používatelia (stĺpec `ucty`, oddelené bodkočiarkou).
* Telegram teraz funguje len pre registrované chat ID. Neregistrovanému bot odpíše jeho chat ID, aby si ho mohol zapísať.

## 1. Import do n8n
1. n8n → **Workflows → Import from File** → `n8n/Cashflow - Appka + Telegram.json` (z tohto repozitára).
2. Skontroluj prihlasovacie údaje (credentials) – mali by sa naviazať samé (Google Sheets, Gemini, Telegram). Ak nie, vyber ich v uzloch s červeným trojuholníkom.
3. Pôvodný workflow **nechaj zapnutý**. V novom je Telegram Trigger zatiaľ vypnutý, aby si nekradli správy (Telegram bot vie posielať správy iba jednému workflow naraz).

## 2. Google prihlásenie (Client ID) – cca 10 minút
1. Otvor <https://console.cloud.google.com/> → vytvor projekt, napr. „Cashflow appka“.
2. **APIs & Services → OAuth consent screen**: typ *External*, názov appky, tvoj e‑mail. V časti *Test users* pridaj seba a priateľku.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID** → typ *Web application*.
4. **Authorized JavaScript origins**: pridaj
   * `http://localhost:5173` (na skúšanie)
   * adresu appky na Vercel (napr. `https://cashflow-xyz.vercel.app`) – doplníme, keď ju budeme mať.
5. Skopíruj **Client ID** (končí na `.apps.googleusercontent.com`).
6. V n8n otvor uzol **Normalizovat vstup (App)** a na riadku `GOOGLE_CLIENT_ID = '...'` ho vlož.

## 3. Tabuľka Používatelia
Súbor **Cashflow – Používatelia** v tvojom Drive:

| email | meno | sheet_id | telegram_chat_id | ucty | aktivny |
|---|---|---|---|---|---|
| Google e‑mail | meno | ID hárku z URL | voliteľné | `Osobný účet;Cash;…` | TRUE / FALSE |

* Priateľkin riadok: prepíš `DOPLN_EMAIL_PRIATELKY@gmail.com` na jej Google e‑mail.
* Pre Telegram doplň do svojho riadku `telegram_chat_id` (nájdeš ho v starších spusteniach pôvodného workflow: Telegram Trigger → `message.chat.id`).

## 4. Prepnutie Telegramu na nový workflow (až keď bude appka otestovaná)
1. V pôvodnom workflow vypni prepínač **Active**.
2. V novom workflow zapni uzol **Telegram Trigger** (pravý klik → Activate) a ulož.
3. Zapni nový workflow (Active).

## Adresy pre appku
* `POST https://mojeautomatizace.eu/webhook/cashflow/zaznam`
  telo: `{ "idToken": "...", "text": "zaplatil som nájom" }` alebo `{ "idToken": "...", "image": "<base64>", "mimeType": "image/jpeg", "ucet": "Cash" }`
* `POST https://mojeautomatizace.eu/webhook/cashflow/prehlad`
  telo: `{ "idToken": "..." }` → vráti účty, mesačné súčty, čakajúce platby a posledné pohyby.

Odpoveď vždy: `{ "ok": true/false, "text": "…správa ako od bota…", "data": {…}, "session": { "token": "…", "exp": … } }`.

### Dlhé prihlásenie (session)
Google ID token platí len 1 hodinu. Uzol **Normalizovat vstup (App)** po overení Googlom vydá vlastný token appky
(`session`, podpísaný HMAC-SHA256, platí 90 dní a pri každom volaní sa obnoví). Appka ho posiela namiesto `idToken`.
* Tajný kľúč je v tom uzle v `SESSION_SECRET`. V repozitári je len zástupný text – **po importe sem vlož náhodný reťazec
  (aspoň 32 znakov)**, inak sa appka odhlási po 1 hodine ako predtým.
* Zmena `SESSION_SECRET` okamžite odhlási všetky zariadenia (napr. pri strate mobilu).

## Aktualizácia workflowu
Aktuálna verzia je vždy v tomto repozitári: `n8n/Cashflow - Appka + Telegram.json`.
1. V n8n otvor workflow → **⋯ → Import from File** a vyber nový súbor (prepíše uzly v otvorenom workflowe), alebo ho importuj ako nový a starý daj **Unpublish**.
2. Skontroluj Google prihlásenie v Google Sheets uzloch (ak niektorý hlási chýbajúce credentials, vyber „Google Sheets account“).
3. **Publish**.

Hárky si hlavičku hľadajú samé (môže byť nad ňou nadpis). Rozpočty pre obrazovku Kategórie sa berú z hárku **Prehľad**: bunka „Rozpočet“, kategória je bunka vľavo.

## Štruktúra tabuľky (od decembra 2026)
Každý používateľ má vlastnú tabuľku s hárkami (hlavička vždy v 1. riadku, **bez roka v názve** – nový rok netreba nič zakladať):

| Hárok | Čo v ňom je |
|---|---|
| Výdavky | Dátum, Mesiac, Kategória, Popis / položky, Suma platby, Mena platby, Kurz, Suma, Suma v CZK, Účet, Zdroj, Zaplatené?, Poznámka, Dlh (ak splátka), Typ |
| Príjmy | Dátum, Popis / zdroj príjmu, Suma, Účet, Prijaté?, Poznámka |
| Presuny | Dátum, Z účtu, Do účtu, Suma, Mena sumy, Kurz, Suma (cez vzorec), Suma Kč, Vykonané?, Poznámka |
| Účty | Účet, Mena, Počiatočný stav (vypĺňaš ty), Aktuálny stav (vzorec), Aktuálny stav v CZK |
| Kategórie | Kategória, Typ (Fixné/Variabilné), Mesačný rozpočet |
| Dlhy | Názov dlhu, Celková suma, Splatené (vzorec z Výdavkov), Zostáva, Mesačná splátka |
| Ciele | Cieľ, Cieľová suma, Našetrené, Mesačne, Termín, Vzhľad (vypĺňa appka) |

Appka ukazuje vždy aktuálny rok, staršie riadky v hárku ostávajú ako história.

## Ranné pripomienky (Telegram)
Workflow má vetvu **„Pripomienky – každé ráno o 7:00“**. Pošle na Telegram, čo treba dnes a zajtra zaplatiť a čo je po splatnosti (posledných 30 dní).
Dostane ju len ten, kto má v tabuľke Používatelia vyplnený `telegram_chat_id`. Čas zmeníš v uzle „Pripomienky - kazde rano o 7:00“.

## Akcie z appky
- **Zmazať** – kôš pri platbe (Platby, Kategórie, hľadanie).
- **Upraviť** – ceruzka: popis, suma, dátum, kategória, účet, zaplatené/prijaté.
- **Rozpočet** – v Kategóriách rozklikni kategóriu → „Mesačný rozpočet“. Zapíše sa do hárku Kategórie.
Pred každou zmenou workflow overí, že riadok v hárku je stále ten istý (inak nič nezmení).

## Kategórie z appky
V appke **Kategórie → Upraviť kategórie** pridáš, premenuješ, zmeníš typ (Fixné/Variabilné) alebo zmažeš kategóriu.
- Premenovanie sa prepíše aj pri všetkých platbách v hárku Výdavky.
- AI (bloček aj textové príkazy) berie zoznam kategórií z hárku **Kategórie** – nová kategória sa dá použiť hneď.

## Ciele sporenia (poháre)
Obrazovka **Ciele** v appke ukladá ciele do hárku **Ciele**. Na zapnutie:
1. V svojej tabuľke pridaj hárok **Ciele** a do 1. riadku napíš: `Cieľ | Cieľová suma | Našetrené | Mesačne | Termín | Vzhľad`.
2. Znova naimportuj tento workflow (pribudli uzly „Prehlad - Ciele“, „Ciel - co spravit?“ a „Sheet - Pridat/Upravit/Zmazat ciel“).
- Ak hárok Ciele chýba, zvyšok appky funguje ďalej, len obrazovka Ciele ukáže tento návod.
- „Odložiť peniaze“ len zvýši stĺpec **Našetrené**. Presun medzi účtami si zapíš ako doteraz (napr. cez Pridať).
- Stĺpec **Vzhľad** (tvar pohára, farba, ikona, štítok) zapisuje appka – ručne ho netreba meniť.

## Viac mien (od decembra 2026)
Účty, výdavky, príjmy aj presuny môžu byť v ľubovoľnej mene (CZK, EUR, USD, GBP, PLN, HUF, CHF…). Appka všetko sčítava v Kč.

* **Účty** – do stĺpca *Mena* napíš kód meny (napr. `USD`). Stĺpec **Kurz do CZK** (F) sa vypĺňa sám cez GOOGLEFINANCE, vzorec v *Aktuálny stav* počíta stav v mene účtu:
  platby v rovnakej mene ako účet sa berú v pôvodnej sume, ostatné sa prepočítajú cez *Suma v CZK* a kurz účtu. *Majetok spolu* v appke = súčet všetkých účtov v Kč.
* **Príjmy** – nové stĺpce **Mena | Kurz | Suma v CZK** (G–I). Prázdna *Mena* = CZK (staršie riadky netreba meniť).
* **Výdavky a presuny** – ako doteraz (*Mena platby / Mena sumy*, *Kurz*, *Suma v CZK*). Kurz sa berie z Frankfurter API (kurzy ECB) v deň zápisu.
* Botovi/appke stačí napísať menu: „obed 24 €“, „dostal som 300 eur na Investície (EUR)“, „Netflix 15 USD každý mesiac k 5.“.

## Chatbot – Asistent
Samostatný workflow **`n8n/Cashflow - Chatbot.json`**, ktorý hlavný workflow volá ako **sub-workflow** (uzol *Chatbot* = Execute Workflow).
Prihlásenie, Telegram a hľadanie používateľa ostávajú v hlavnom workflowe; chatbot dostane už len `sheetId`, meno a otázku, prečíta si hárky
(Výdavky, Príjmy, Účty, Kategórie, Presuny, Ciele, Dlhy), zhrnie ich pre AI a odpovie. Nič nezapisuje.

```
Telegram / appka ─► hlavný workflow ─► AI rozpozná príkaz
                                         ├─ zápis (výdavok, príjem, presun…) ─► ako doteraz
                                         └─ „otazka“ ─┐
appka: obrazovka Asistent ─────────────────────────────┴─► Chatbot (sub-workflow) ─► odpoveď
```

### Nastavenie (raz)
1. n8n → **Import from File** → `n8n/Cashflow - Chatbot.json` → ulož (netreba ho publikovať, spúšťa ho hlavný workflow).
   Skontroluj credentials v uzloch *Nacitat …* (Google Sheets) a *Gemini* (Google Gemini).
2. Naimportuj aktualizovaný `n8n/Cashflow - Appka + Telegram.json` (postup vyššie).
3. V hlavnom workflowe otvor uzol **Chatbot** → *Workflow* → **From list** → vyber **Cashflow - Chatbot** → **Publish**.

### Ako sa používa
* **Appka** – ikona bubliny v hornej lište (na PC aj položka *Asistent* v menu). Rozhovor si pamätá posledných 10 správ, *Nový rozhovor* začne odznova.
* **Telegram** – stačí napísať otázku („koľko som minul na jedlo?“, „zmestím sa do rozpočtu?“). Rozhovor sa začína každý deň nanovo.
* **Jedna správa môže miešať rôzne zápisy**: „zaplatil som nájom, včera káva 80 z cashu a previedol som 500 zo sporiaceho“. Každý zápis ide do svojho hárku (vetva *Viac - …*).
  Prevod medzi vlastnými účtami a výber z bankomatu nie sú výdavok. Ak chýba jedna strana prevodu, použije sa hlavný účet. Položky bez sumy asistent nezapíše a napíše ktoré.
* **Dátumy**: „včera“, „v piatok“, „12.12.“. Platba s budúcim dátumom sa uloží ako nezaplatená.
* Model zmeníš v sub-workflowe v uzle **Gemini**, správanie (tón, dĺžku odpovedí) v uzle **Pripravit kontext** (premenná `systemPrompt`).

## Správa účtov v appke
Prehľad → karta **Účty** → **Upraviť**: pridáš účet (názov, mena, počiatočný stav), premenuješ ho, zmeníš menu alebo počiatočný stav, alebo ho zmažeš.
* Zapisuje sa do hárku **Účty**. Nový účet ide do prvého voľného riadku nad „Spolu (CZK)“ a workflow mu doplní aj vzorce (stav, kurz).
* Premenovanie sa prepíše aj vo Výdavkoch, Príjmoch a Presunoch.
* Zmazanie vyčistí len názov, menu a počiatočný stav (vzorce v riadku ostanú pre ďalší účet). Staršie platby si názov ponechajú.
* Zoznam účtov pre AI (bločky, príkazy) sa odteraz berie z hárku Účty, nie zo stĺpca `ucty` v tabuľke Používatelia (ten sa použije, len ak je hárok prázdny).
  Keď v príkaze nenapíšeš menu, použije sa mena účtu (napr. „obed 12 z Revolut EUR“ = 12 €).

## Grafy v appke (tok peňazí, kalendár, majetok)
* **Tok peňazí** a **Kalendár** počíta appka z príjmov a výdavkov, ktoré už dostáva. Uzol *Prehlad - Presuny* k nim pridáva presuny (`presunyRok`), aby bolo v toku vidno investície a sporenie zvlášť.
  Druh účtu sa určuje podľa názvu: „invest…“, „trading…“, „krypto…“ sú investície, „spor…“ a „rezerv…“ sporenie, ostatné sú bežné účty.
* **Vývoj majetku** berie uložené denné stavy (`majetokHistoria`) z data table **cashflow_majetok_historia**. Kde stav chýba, appka ho odhadne z príjmov a výdavkov a nakreslí čiarkovane.

Nastavenie (raz):
1. n8n → **Data tables** → vytvor `cashflow_majetok_historia` so stĺpcami `sheet_id` (string), `datum` (string), `majetok_czk` (number), `ucty` (string).
2. Naimportuj `n8n/Cashflow - Denny stav majetku.json` a publikuj ho. Každý deň o 23:40 uloží stav účtov každého používateľa.
3. V hlavnom workflowe pridaj za *Prehlad - spocitat* uzly *Prehlad - Presuny* → *Prehlad - Historia majetku* → *Prehlad - doplnit grafy* (nájdeš ich v `n8n/Cashflow - Appka + Telegram.json`) a posledný napoj na *Odpoved - kam?*.
   Celý súbor cez bežiaci workflow neimportuj, v n8n sú aj novšie úpravy.

Bez týchto krokov grafy fungujú tiež, len bez vetiev investícií a sporenia a s odhadom namiesto uloženej histórie.

## Investície v appke (broker)
* Obrazovka **Grafy → Investície** ukazuje hodnotu účtu u brokera, pozície so ziskom od nákupu, vývoj hodnoty a obchody za 30 dní. Vidí ju len ten, kto má v tabuľke pozícií vlastný riadok.
* Dáta pripravuje workflow *Cashflow - Banka (Synci)* každé 3 hodiny. Ukladá ich do data tables **cashflow_investicie_pozicie** (`sheet_id`, `hodnota`, `mena`, `hodnota_czk`, `stav_k`, `pozicie`, `obchody`; pozície a obchody sú JSON text) a **cashflow_investicie_hodnota** (`sheet_id`, `datum`, `hodnota`, `mena`, `hodnota_czk`, `stav_k`; jeden riadok na deň).
* V hlavnom workflowe ich do odpovede pridávajú uzly *Prehlad - Investicie* → *Prehlad - Investicie historia* → *Prehlad - doplnit investicie* (`data.investicie`).
* Obchody sa nikdy nezapisujú do Výdavkov ani Príjmov.
