# Cashflow – webová appka (PC aj mobil)

React + Vite. Dáta číta a zapisuje cez n8n workflow „Cashflow v2“ (Webhooky `/webhook/cashflow/zaznam` a `/webhook/cashflow/prehlad`).
Prihlásenie: Google (Client ID je v `src/config.js`).

## Ukážka bez prihlásenia
Na adrese appky pridaj `?demo`, napr. `https://tvoja-appka.vercel.app/?demo`. Používa vymyslené dáta, nič neukladá.

## Nasadenie na Vercel (cez GitHub – odporúčané)
1. Na GitHube vytvor nový **súkromný** repozitár (napr. `cashflow-app`) a nahraj doň obsah tohto priečinka.
2. Na <https://vercel.com> → **Add New → Project** → vyber ten repozitár.
   Framework sa rozpozná sám (Vite). Nič ďalšie netreba nastavovať → **Deploy**.
3. Po nasadení dostaneš adresu, napr. `https://cashflow-app-xyz.vercel.app`.
4. Túto adresu pridaj v Google Cloud → **Google Auth Platform → Clients → (tvoj klient) → Authorized JavaScript origins** a ulož.
   (Prejavenie zmeny môže trvať pár minút.)
5. Otvor adresu, prihlás sa cez Google. Na mobile: v prehliadači **Pridať na plochu** – appka sa potom otvára ako samostatná aplikácia.

Každá ďalšia zmena nahraná na GitHub sa na Verceli nasadí sama.

## Ako appka hovorí s n8n
`vercel.json` presmeruje `/api/zaznam` a `/api/prehlad` na n8n. Prehliadač tak volá vlastnú adresu appky,
takže netreba riešiť CORS a adresa n8n nie je v kóde appky.

## Lokálne spustenie (voliteľné, treba Node.js 20+)
```
npm install
npm run dev
```
Otvor `http://localhost:5173` (táto adresa už je v Google Cloud povolená).
