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
  mesiace[mes - 1] = { mesiac: mes, prijate: 1000, prijmyOcakavane: 48000, zaplatene: 4260, vydavkyOcakavane: 21500 };
  for (let m = mes + 1; m <= 12; m++) mesiace[m - 1] = { mesiac: m, prijate: 0, prijmyOcakavane: 48000, zaplatene: 0, vydavkyOcakavane: 21500 };

  return {
    meno: 'Demo', email: 'demo@example.com', rok, dnes: d(dnes.getDate()),
    ucty: [
      { nazov: 'Osobný účet', suma: 78036, mena: 'CZK' },
      { nazov: 'Sporiaci účet', suma: 14626, mena: 'CZK' },
      { nazov: 'Investície (CZK)', suma: 68198, mena: 'CZK' },
      { nazov: 'Investície (EUR)', suma: 2600, mena: 'EUR' },
      { nazov: 'Cash', suma: 12270, mena: 'CZK' },
    ],
    majetokCzk: 173130,
    mesiace,
    tentoMesiac: {
      mesiac: mes,
      kategorie: { Jedlo: 1860, Tankovanie: 1800, Zábava: 600 },
      cakajuce: [
        { typ: 'vydavok', datum: d(Math.min(28, dnes.getDate() + 1)), popis: 'Nájom', kategoria: 'Bývanie', suma: 18000, mena: 'CZK' },
        { typ: 'prijem', datum: d(Math.min(28, dnes.getDate() + 6)), popis: 'Hlavný príjem – práca', suma: 48000, ucet: 'Osobný účet' },
        { typ: 'vydavok', datum: d(Math.min(28, dnes.getDate() + 11)), popis: 'Splátka pôžičky', kategoria: 'Splátka dlhu', suma: 2500, mena: 'CZK', dlh: 'Pôžička' },
        { typ: 'vydavok', datum: d(28), popis: 'Claude', kategoria: 'Predplatné', suma: 1000, mena: 'EUR', sumaPovodna: 40 },
      ],
    },
    posledne: [
      { datum: d(Math.max(1, dnes.getDate())), popis: 'BILLA', kategoria: 'Jedlo', zdroj: 'Bloček', suma: 374.1, poloziek: 8 },
      { datum: d(Math.max(1, dnes.getDate() - 1)), popis: 'ORLEN', kategoria: 'Tankovanie', zdroj: 'Tankovanie', suma: 898.9, poloziek: 1 },
      { datum: d(Math.max(1, dnes.getDate() - 2)), popis: 'Kino', kategoria: 'Zábava', zdroj: 'Príkaz', suma: 600, poloziek: 1 },
      { datum: d(Math.max(1, dnes.getDate() - 4)), popis: 'Kaufland', kategoria: 'Jedlo', zdroj: 'Bloček', suma: 1485.9, poloziek: 14 },
    ],
  };
}

export function demoZaznam(body) {
  if (body.image) return { ok: true, text: `✅ Zapísané: BILLA — 374.1 CZK (${body.ucet || 'Osobný účet'})\n(ukážka – nič sa naozaj neuložilo)` };
  return { ok: true, text: `✅ Rozumiem: „${body.text}“\n(ukážka – v skutočnej appke to spracuje n8n a zapíše do hárku)` };
}
