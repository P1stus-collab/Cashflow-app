// Vypocty pre zalozku Grafy: tok penazi, kalendar vydavkov, vyvoj majetku.
import { MESIACE, MESIACE_SKR } from './format';

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const sucet = (a) => a.reduce((s, x) => s + (x.suma || 0), 0);
const iso = (r, m, d) => `${r}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export const poslednyDen = (rok, mesiac) => new Date(rok, mesiac, 0).getDate();

// druh uctu podla nazvu: investicie | sporenie | bezne
export function druhUctu(nazov) {
  const n = norm(nazov);
  if (/invest|trading|broker|akcie|etf|krypto|crypto/.test(n)) return 'investicie';
  if (/spori|spore|rezerv/.test(n)) return 'sporenie';
  return 'bezne';
}

// najvacsie polozky ostanu, zvysok sa zluci pod jeden nazov (aj s rovnomennou polozkou)
function zluc(mapa, max, zvysokNazov) {
  const vsetky = Object.entries(mapa).map(([nazov, suma]) => ({ nazov, suma })).filter((x) => x.suma > 0).sort((a, b) => b.suma - a.suma);
  if (vsetky.length <= max) return vsetky;
  const hlavne = vsetky.filter((x) => x.nazov !== zvysokNazov).slice(0, max - 1);
  const zvysok = sucet(vsetky.filter((x) => !hlavne.includes(x)));
  return [...hlavne, { nazov: zvysokNazov, suma: zvysok }];
}

// Kam odisli peniaze v danom mesiaci. Rata len to, co uz naozaj prislo a odislo.
export function tokPenazi(data, mesiac) {
  const prijmy = {}, vydavky = {};
  for (const p of data.prijmyRok || []) if (p.mesiac === mesiac && p.prijate) { const k = String(p.popis || 'Príjem').trim(); prijmy[k] = (prijmy[k] || 0) + p.suma; }
  for (const v of data.vydavkyRok || []) if (v.mesiac === mesiac && v.zaplatene) vydavky[v.kategoria] = (vydavky[v.kategoria] || 0) + v.suma;
  const zdroje = zluc(prijmy, 5, 'Ostatné príjmy');
  const kategorie = zluc(vydavky, 8, 'Ostatné');
  const prijmySpolu = sucet(zdroje), vydavkySpolu = sucet(kategorie);

  // presuny na investicie / sporenie (cisto: vklady minus vybery); starsi n8n ich neposiela
  const odlozene = { investicie: 0, sporenie: 0 };
  for (const p of data.presunyRok || []) {
    if (p.mesiac !== mesiac || !p.vykonane) continue;
    const z = druhUctu(p.z), na = druhUctu(p.na);
    if (z === na) continue;
    if (na !== 'bezne') odlozene[na] += p.suma;
    if (z !== 'bezne') odlozene[z] -= p.suma;
  }
  const ulozene = [
    { nazov: 'Investície', suma: Math.max(0, odlozene.investicie) },
    { nazov: 'Sporenie', suma: Math.max(0, odlozene.sporenie) },
  ].filter((x) => x.suma > 0);
  const rozdiel = prijmySpolu - vydavkySpolu;
  const zvysok = rozdiel - sucet(ulozene);
  if (zvysok > 0.5) ulozene.push({ nazov: 'Zostalo na účtoch', suma: zvysok });
  // odislo viac, nez prislo -> chybajuca cast isla z penazi, ktore uz na uctoch boli
  const zUctov = zvysok < -0.5 ? -zvysok : 0;
  return { zdroje, kategorie, ulozene, prijmySpolu, vydavkySpolu, rozdiel, zUctov, spolu: prijmySpolu + zUctov };
}

// Mriezka mesiaca: { dni: [{ den, zaplatene, caka, prijem, vydavky, prijmy }], posun (prazdne policka pred 1.), bezDatumu }
export function kalendar(data, mesiac) {
  const { rok } = data;
  const dni = Array.from({ length: poslednyDen(rok, mesiac) }, (_, i) => ({ den: i + 1, zaplatene: 0, caka: 0, prijem: 0, vydavky: [], prijmy: [] }));
  let spolu = 0, caka = 0, bezDatumu = 0;
  for (const v of data.vydavkyRok || []) {
    if (v.mesiac !== mesiac) continue;
    if (v.zaplatene) spolu += v.suma; else caka += v.suma;
    if (!v.datum) { bezDatumu += v.suma; continue; }
    const d = dni[Number(v.datum.slice(8, 10)) - 1];
    d.vydavky.push(v);
    if (v.zaplatene) d.zaplatene += v.suma; else d.caka += v.suma;
  }
  for (const p of data.prijmyRok || []) {
    if (p.mesiac !== mesiac || !p.datum) continue;
    const d = dni[Number(p.datum.slice(8, 10)) - 1];
    d.prijmy.push(p);
    if (p.prijate) d.prijem += p.suma;
  }
  return { dni, posun: (new Date(rok, mesiac - 1, 1).getDay() + 6) % 7, spolu, caka, bezDatumu };
}

// Majetok na konci mesiacov (max 12) a dnes. Kde je ulozeny denny stav (majetokHistoria), pouzije sa ten.
// Inak odhad: od najblizsieho neskorsieho znameho stavu sa odratia prijmy a pripocitaju vydavky.
export function vyvojMajetku(data) {
  const { rok, dnes } = data;
  const mesTeraz = data.tentoMesiac.mesiac;
  const historia = (data.majetokHistoria || []).filter((h) => h.datum < dnes).sort((a, b) => a.datum.localeCompare(b.datum));
  const znme = [...historia, { datum: dnes, majetok: data.majetokCzk }];
  const pohyby = [
    ...(data.prijmyRok || []).filter((p) => p.prijate).map((p) => ({ datum: p.datum || iso(rok, p.mesiac, 1), suma: p.suma })),
    ...(data.vydavkyRok || []).filter((v) => v.zaplatene).map((v) => ({ datum: v.datum || iso(rok, v.mesiac, 1), suma: -v.suma })),
  ];
  const prvyPohyb = pohyby.reduce((m, p) => (p.datum < m ? p.datum : m), dnes);
  const body = [];
  for (let i = 11; i >= 1; i--) {
    const z = new Date(rok, mesTeraz - 1 - i, 1);
    const r = z.getFullYear(), m = z.getMonth() + 1;
    const koniec = iso(r, m, poslednyDen(r, m));
    const spolocne = { label: MESIACE_SKR[m - 1], popis: `Koniec mesiaca ${MESIACE[m - 1]} ${r}` };
    const ulozeny = historia.filter((h) => h.datum.slice(0, 7) === koniec.slice(0, 7)).pop();
    if (ulozeny) { body.push({ ...spolocne, stav: ulozeny.majetok, odhad: false }); continue; }
    // pohyby pozname len od zaciatku roka a len odkedy si ich zacal(a) zapisovat
    if (koniec < prvyPohyb.slice(0, 7)) continue;
    const kotva = znme.find((h) => h.datum > koniec);
    const zmena = pohyby.filter((p) => p.datum > koniec && p.datum <= kotva.datum).reduce((s, p) => s + p.suma, 0);
    body.push({ ...spolocne, stav: kotva.majetok - zmena, odhad: true });
  }
  body.push({ label: 'dnes', popis: 'Dnes', stav: data.majetokCzk, odhad: false });
  return body;
}

export function skladbaMajetku(ucty) {
  const s = { investicie: 0, bezne: 0, sporenie: 0, dlh: 0 };
  for (const u of ucty) {
    const v = u.sumaCzk ?? (u.mena === 'CZK' ? u.suma : 0);
    if (v < 0) s.dlh += v; else s[druhUctu(u.nazov)] += v;
  }
  return s;
}
