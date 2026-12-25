// Ukazkove data (adresa s ?demo) - aby sa appka dala vyskusat aj bez n8n.
const dnes = new Date();
const rok = dnes.getFullYear();
const mes = dnes.getMonth() + 1;
const d = (den, m = mes) => `${rok}-${String(m).padStart(2, '0')}-${String(den).padStart(2, '0')}`;

export function demoPrehlad() {
  const mesiace = Array.from({ length: 12 }, (_, i) => ({ mesiac: i + 1, prijate: 0, prijmyOcakavane: 0, zaplatene: 0, vydavkyOcakavane: 0 }));
  const hist = [[56240, 22532], [54000, 21930], [49000, 23410]];
  for (let i = 1; i <= 3; i++) {
    const m = mes - i;
    if (m >= 1) { mesiace[m - 1].prijate = hist[3 - i][0]; mesiace[m - 1].zaplatene = hist[3 - i][1]; }
  }
  const vydavky = demoVydavky();
  const teraz = vydavky.filter((v) => v.mesiac === mes);
  const zaplatene = teraz.filter((v) => v.zaplatene), cakaju = teraz.filter((v) => !v.zaplatene);
  const sucet = (a) => Math.round(a.reduce((n, v) => n + v.suma, 0));
  const kategorie = {};
  for (const v of zaplatene) kategorie[v.kategoria] = (kategorie[v.kategoria] || 0) + v.suma;
  mesiace[mes - 1] = { mesiac: mes, prijate: 1000, prijmyOcakavane: 48000, zaplatene: sucet(zaplatene), vydavkyOcakavane: sucet(cakaju) };
  for (let m = mes + 1; m <= 12; m++) mesiace[m - 1] = { mesiac: m, prijate: 0, prijmyOcakavane: 48000, zaplatene: 0, vydavkyOcakavane: 21500 };

  return {
    meno: 'Demo', email: 'demo@example.com', rok, dnes: d(dnes.getDate()),
    ucty: [
      { nazov: 'Osobný účet', suma: 78036, mena: 'CZK' },
      { nazov: 'Sporiaci účet', suma: 14626, mena: 'CZK' },
      { nazov: 'Investície (CZK)', suma: 68198, mena: 'CZK' },
      { nazov: 'Investície (EUR)', suma: 2600, mena: 'EUR', sumaCzk: 63570, kurz: 24.45 },
      { nazov: 'Cash', suma: 12270, mena: 'CZK' },
    ],
    majetokCzk: 236700,
    kurzy: { CZK: 1, EUR: 24.45 },
    mesiace,
    tentoMesiac: {
      mesiac: mes,
      kategorie,
      cakajuce: [
        ...cakaju.map((v) => ({ ...v, typ: 'vydavok' })),
        { typ: 'prijem', datum: d(Math.min(28, dnes.getDate() + 6)), popis: 'Hlavný príjem – práca', suma: 48000, ucet: 'Osobný účet', riadok: 8 },
      ].sort((a, b) => a.datum.localeCompare(b.datum)),
    },
    rozpocty: { Jedlo: 6000, Tankovanie: 3000, Zábava: 1500, Bývanie: 18500, Predplatné: 1300 },
    zoznamKategorii: ['Jedlo', 'Tankovanie', 'Bývanie', 'Doprava', 'Splátky', 'Predplatné', 'Zábava', 'Ostatné'],
    kategorieInfo: [['Jedlo', 'Variabilné'], ['Tankovanie', 'Variabilné'], ['Bývanie', 'Fixné'], ['Doprava', 'Variabilné'], ['Splátky', 'Fixné'], ['Predplatné', 'Fixné'], ['Zábava', 'Variabilné'], ['Ostatné', 'Variabilné']].map(([nazov, typ]) => ({ nazov, typ })),
    vydavkyRok: vydavky,
    ciele: demoCiele,
    presunyRok: Array.from({ length: mes }, (_, i) => [
      { mesiac: i + 1, datum: d(2, i + 1), z: 'Osobný účet', na: 'Investície (CZK)', suma: 5000, vykonane: true },
      { mesiac: i + 1, datum: d(2, i + 1), z: 'Osobný účet', na: 'Sporiaci účet', suma: 3000, vykonane: true },
    ]).flat(),
    majetokHistoria: [5, 4, 3, 2, 1].filter((i) => mes - i >= 1).map((i) => ({ datum: d(28, mes - i), majetok: 236700 - i * 14000 + (i % 2) * 5000 })),
    investicie: demoInvesticie(),
    prijmyRok: demoPrijmy(),
    planovane: demoPlan,
    posledne: [
      { datum: d(Math.max(1, dnes.getDate())), popis: 'BILLA', kategoria: 'Jedlo', zdroj: 'Bloček', suma: 374.1, poloziek: 8 },
      { datum: d(Math.max(1, dnes.getDate() - 1)), popis: 'ORLEN', kategoria: 'Tankovanie', zdroj: 'Tankovanie', suma: 898.9, poloziek: 1 },
      { datum: d(Math.max(1, dnes.getDate() - 2)), popis: 'Kino', kategoria: 'Zábava', zdroj: 'Príkaz', suma: 600, poloziek: 1 },
      { datum: d(Math.max(1, dnes.getDate() - 4)), popis: 'Kaufland', kategoria: 'Jedlo', zdroj: 'Bloček', suma: 1485.9, poloziek: 14 },
    ],
  };
}

function demoInvesticie() {
  const pred = (n) => { const x = new Date(rok, mes - 1, dnes.getDate() - n, 12); return x.toISOString().slice(0, 10); };
  const poz = (symbol, nazov, druh, kusy, mena, cena, nakup, kurz) => ({ symbol, nazov, druh, kusy, mena, cena, hodnota: kusy * cena, czk: kusy * cena * kurz, nakup, ziskCzk: (cena - nakup) * kusy * kurz, ziskPct: (cena / nakup - 1) * 100 });
  const pozicie = [poz('VWCE.DE', 'Vanguard FTSE All-World UCITS ETF', 'ETF', 14, 'EUR', 142.3, 126.1, 24.45), poz('KO', 'The Coca-Cola Company', 'STOCK', 9.5, 'USD', 71.2, 64.4, 22.9), poz('NKE', 'NIKE, Inc.', 'STOCK', 1.8, 'USD', 63.1, 78.5, 22.9)];
  const czk = pozicie.reduce((s, p) => s + p.czk, 0);
  return { hodnota: czk / 24.45, mena: 'EUR', czk, stavK: dnes.toISOString(), pozicie,
    obchody: [{ datum: pred(6), typ: 'BUY', symbol: 'KO', nazov: 'The Coca-Cola Company', kusy: 2, suma: 141.8, mena: 'USD' }],
    historia: Array.from({ length: 21 }, (_, i) => ({ datum: pred(20 - i), czk: i === 20 ? czk : czk * (0.94 + i * 0.003 + (i % 3) * 0.005) })) };
}

// naplanovane platby na rok dopredu (ako riadky v harku)
let demoRiadok = 500;
const demoSeria = (typ, popis, kategoria, den, suma, extra = {}) => Array.from({ length: 12 }, (_, i) => {
  const x = new Date(rok, mes - 1 + i + (den < dnes.getDate() ? 1 : 0), den);
  const n = demoRiadok++;
  return { typ, popis, kategoria, datum: `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(den).padStart(2, '0')}`, suma, sumaPovodna: suma, mena: 'CZK', ucet: 'Osobný účet', opakovanie: null, riadok: n, riadky: [n], ...extra };
});
const demoPlan = [
  ...demoSeria('vydavok', 'Nájom', 'Bývanie', 20, 18000),
  ...demoSeria('vydavok', 'Claude', 'Predplatné', 28, 1000, { mena: 'EUR', sumaPovodna: 40 }),
  ...demoSeria('vydavok', 'Spotify', 'Predplatné', 17, 169).slice(0, 2),
  ...demoSeria('vydavok', 'Splátka pôžičky', 'Splátky', 12, 2500),
  ...demoSeria('prijem', 'Hlavný príjem – práca', null, 15, 48000),
];

const demoCiele = [
  { nazov: 'Dovolenka – leto', ciel: 25000, nasetrene: 18000, mesacne: 2000, termin: `${rok + 1}-06`, vzhlad: { tvar: 'klasicky', farba: '#0F8A7E', ikona: 'lietadlo', stitok: '', hladina: 'vlny', ukaz: 'percenta' }, riadok: 2 },
  { nazov: 'Notebook', ciel: 35000, nasetrene: 21500, mesacne: 1500, termin: '', vzhlad: { tvar: 'zavaranina', farba: '#6D4AE0', ikona: 'notebook', stitok: '', hladina: 'bublinky', ukaz: 'percenta' }, riadok: 3 },
  { nazov: 'Rezerva na 3 mesiace', ciel: 50000, nasetrene: 14626, mesacne: 3000, termin: '', vzhlad: { tvar: 'gula', farba: '#1D4ED8', ikona: 'stit', stitok: '', hladina: 'vlny', ukaz: 'percenta' }, riadok: 4 },
  { nazov: 'Auto', ciel: 150000, nasetrene: 45000, mesacne: 5000, termin: `${rok + 2}-09`, vzhlad: { tvar: 'flasa', farba: '#C2410C', ikona: 'auto', stitok: '', hladina: 'hladka', ukaz: 'suma' }, riadok: 5 },
];

export function demoZaznam(body) {
  if (body.akcia === 'ciel') {
    const c = body.ciel || {};
    const i = demoCiele.findIndex((x) => x.nazov === c.povodny);
    const t = { pridat: 'pridaný', upravit: 'upravený', zmazat: 'zmazaný', vzhlad: 'vzhľad uložený', odlozit: 'aktualizovaný' }[body.op] || 'upravený';
    if (body.op === 'pridat') demoCiele.push({ nazov: c.nazov, ciel: c.ciel, nasetrene: c.nasetrene || 0, mesacne: c.mesacne || 0, termin: c.termin || '', vzhlad: c.vzhlad, riadok: demoCiele.length + 2 });
    else if (i >= 0 && body.op === 'zmazat') demoCiele.splice(i, 1);
    else if (i >= 0 && body.op === 'vzhlad') demoCiele[i] = { ...demoCiele[i], vzhlad: c.vzhlad };
    else if (i >= 0 && body.op === 'odlozit') demoCiele[i] = { ...demoCiele[i], nasetrene: Math.max(0, demoCiele[i].nasetrene + c.vklad) };
    else if (i >= 0 && body.op === 'upravit') demoCiele[i] = { ...demoCiele[i], nazov: c.nazov || demoCiele[i].nazov, ciel: c.ciel === '' ? demoCiele[i].ciel : c.ciel, nasetrene: c.nasetrene === '' ? demoCiele[i].nasetrene : c.nasetrene, mesacne: c.mesacne || 0, termin: c.termin || '' };
    return { ok: true, text: `✅ Cieľ ${c.nazov || c.povodny}: ${t} (ukážka – uloží sa len do obnovenia stránky)` };
  }
  if (body.akcia === 'kategoria') return { ok: true, text: `✅ ${body.op === 'pridat' ? 'Pridaná' : body.op === 'zmazat' ? 'Zmazaná' : 'Upravená'} kategória ${body.novy || body.kategoria} (ukážka)` };
  if (body.akcia === 'upravit' && body.op === 'naplanovat') {
    const z = body.zmeny;
    for (const datum of z.datumy) {
      const n = demoRiadok++;
      demoPlan.push({ typ: body.harok === 'prijmy' ? 'prijem' : 'vydavok', popis: body.popis, kategoria: z.kategoria, datum, suma: Math.round(z.suma * (z.kurz || 1)), sumaPovodna: z.suma, mena: z.mena, ucet: z.ucet, opakovanie: z.opakovanie, riadok: n, riadky: [n] });
    }
    return { ok: true, text: `🗓️ Naplánované: ${body.popis} (ukážka – uloží sa len do obnovenia stránky)` };
  }
  if (body.akcia === 'upravit') return { ok: true, text: `✏️ Upravené: ${body.popis} (ukážka – nič sa naozaj nezmenilo)` };
  if (body.akcia === 'rozpocet') return { ok: true, text: `✅ Rozpočet ${body.kategoria}: ${body.suma} Kč (ukážka)` };
  if (body.akcia === 'zmazat') return { ok: true, text: `🗑️ Zmazané: ${body.popis} (ukážka – nič sa naozaj nezmazalo)` };
  if (body.akcia === 'ucet') return { ok: true, text: `✅ Účet ${body.ucet?.nazov || body.ucet?.povodny} ${body.op === 'pridat' ? 'pridaný' : body.op === 'zmazat' ? 'zmazaný' : 'upravený'} (ukážka – nič sa naozaj nezmenilo)` };
  if (body.akcia === 'chat') return { ok: true, text: `V ukážke neviem čítať skutočné dáta, ale v appke ti odpoviem z tvojej tabuľky. Napríklad: tento mesiac si zatiaľ minul **25 960 Kč**, z toho najviac na **Bývanie (18 000 Kč)**. Do rozpočtu sa zatiaľ zmestíš.` };
  if (body.image) return { ok: true, text: `✅ Zapísané: BILLA — 374.1 CZK (${body.ucet || 'Osobný účet'})\n(ukážka – nič sa naozaj neuložilo)` };
  return { ok: true, text: `✅ Rozumiem: „${body.text}“\n(ukážka – v skutočnej appke to spracuje n8n a zapíše do hárku)` };
}

function demoPrijmy() {
  const r = [
    { mesiac: mes, datum: d(1), popis: 'Fleda', suma: 1000, ucet: 'Cash', prijate: true, riadok: 9 },
    { mesiac: mes, datum: d(15), popis: 'Hlavný príjem – práca', suma: 48000, ucet: 'Osobný účet', prijate: false, riadok: 8 },
  ];
  for (let m = mes - 1; m >= 1; m--) {
    r.push({ mesiac: m, datum: d(15, m), popis: 'Hlavný príjem – práca', suma: 48000, ucet: 'Osobný účet', prijate: true, riadok: 20 + m * 2 });
    r.push({ mesiac: m, datum: d(6, m), popis: 'Fleda', suma: 2500 + m * 100, ucet: 'Cash', prijate: true, riadok: 21 + m * 2 });
  }
  return r;
}

function demoVydavky() {
  const den = dnes.getDate();
  const r = [];
  const pridaj = (m, dd, popis, kategoria, typ, suma, zaplatene, extra = {}) =>
    r.push({ riadky: [r.length + 2], riadok: r.length + 2, mesiac: m, datum: d(Math.max(1, Math.min(28, dd)), m), popis, kategoria, typ, zdroj: 'Príkaz', ucet: 'Osobný účet', zaplatene, suma, poloziek: 1, mena: 'CZK', ...extra });
  for (let m = 1; m <= mes; m++) {
    const teraz = m === mes;
    pridaj(m, 1, 'Nájom', 'Bývanie', 'Fixné', 18000, !teraz || den > 1);
    pridaj(m, 28, 'Claude', 'Predplatné', 'Fixné', 1000, !teraz, { mena: 'EUR', sumaPovodna: 40 });
    pridaj(m, 12, 'Splátka pôžičky', 'Splátky', 'Fixné', 2500, !teraz || den > 12, { dlh: 'Pôžička' });
    if (teraz) {
      pridaj(m, 27, 'Internet', 'Bývanie', 'Fixné', 450, false);
      pridaj(m, 28, 'Netflix', 'Predplatné', 'Fixné', 259, false);
      pridaj(m, den, 'BILLA', 'Jedlo', 'Variabilné', 374.1, true, { zdroj: 'Bloček', poloziek: 8 });
      pridaj(m, den - 4, 'Kaufland', 'Jedlo', 'Variabilné', 1485.9, true, { zdroj: 'Bloček', poloziek: 14 });
      pridaj(m, den - 1, 'ORLEN', 'Tankovanie', 'Variabilné', 898.9, true, { zdroj: 'Tankovanie' });
      pridaj(m, den - 6, 'Shell', 'Tankovanie', 'Variabilné', 901.1, true, { zdroj: 'Tankovanie' });
      pridaj(m, den - 2, 'Kino', 'Zábava', 'Variabilné', 600, true);
      pridaj(m, den - 3, 'Koncert', 'Zábava', 'Variabilné', 1200, true);
    } else {
      pridaj(m, 5, 'Lidl', 'Jedlo', 'Variabilné', 2400 + m * 130, true, { zdroj: 'Bloček', poloziek: 11 });
      pridaj(m, 19, 'Albert', 'Jedlo', 'Variabilné', 2900, true, { zdroj: 'Bloček', poloziek: 17 });
      pridaj(m, 9, 'OMV', 'Tankovanie', 'Variabilné', 1650, true, { zdroj: 'Tankovanie' });
      pridaj(m, 15, 'Netflix', 'Predplatné', 'Fixné', 259, true);
    }
  }
  return r;
}
