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

Odpoveď vždy: `{ "ok": true/false, "text": "…správa ako od bota…", "data": {…} }`.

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
