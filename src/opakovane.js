// Vypocty pre kalendar platieb (Platby -> Kalendár): co kedy odide a pride, opakovane platby, navrhy.
// Zdrojom su naplanovane riadky v harkoch Vydavky a Prijmy (data.planovane), takze ich vidi aj prognoza,
// asistent a import z banky, ktory ich po zauctovani sam oznaci ako zaplatene.
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const iso = (r, m, d) => `${r}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const casti = (s) => s.split('-').map(Number);
const dniMedzi = (a, b) => { const [r1, m1, d1] = casti(a), [r2, m2, d2] = casti(b); return Math.round((Date.UTC(r2, m2 - 1, d2) - Date.UTC(r1, m1 - 1, d1)) / 86400000); };

export const OPAKOVANIE = [
  { id: 'mesacne', nazov: 'Každý mesiac', skratka: 'mesačne', mesiace: 1, pocet: 12, naMesiac: 1 },
  { id: 'tyzdenne', nazov: 'Každý týždeň', skratka: 'týždenne', dni: 7, pocet: 26, naMesiac: 52 / 12 },
  { id: 'stvrtrocne', nazov: 'Každé 3 mesiace', skratka: 'štvrťročne', mesiace: 3, pocet: 4, naMesiac: 1 / 3 },
  { id: 'rocne', nazov: 'Každý rok', skratka: 'ročne', mesiace: 12, pocet: 2, naMesiac: 1 / 12 },
  { id: 'raz', nazov: 'Iba raz', skratka: 'jednorazovo', pocet: 1, naMesiac: 0 },
];
export const opakovanie = (id) => OPAKOVANIE.find((o) => o.id === id) || OPAKOVANIE[4];

// n-ty termin od prveho datumu; den sa prisposobi kratsim mesiacom (31. -> 28. 2. -> 31. 3.)
export function termin(prvy, id, n, den) {
  const o = opakovanie(id);
  const [r, m, d] = casti(prvy);
  if (o.dni) { const x = new Date(Date.UTC(r, m - 1, d + o.dni * n)); return x.toISOString().slice(0, 10); }
  const abs = r * 12 + m - 1 + (o.mesiace || 0) * n;
  const rr = Math.floor(abs / 12), mm = (abs % 12) + 1;
  return iso(rr, mm, Math.min(den || d, new Date(rr, mm, 0).getDate()));
}

// datumy, ktore sa naplanuju (bez "do" na rok dopredu, s "do" najviac 60)
export function terminy(prvy, id, doDatumu, den) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(prvy || '')) return [];
  const o = opakovanie(id);
  const max = id === 'raz' ? 1 : doDatumu ? 60 : o.pocet;
  const t = [];
  for (let n = 0; n < max; n++) {
    const x = termin(prvy, id, n, den);
    if (doDatumu && x > doDatumu) break;
    t.push(x);
  }
  return t;
}

export const planovane = (data) => (data.planovane || data.tentoMesiac.cakajuce || []).filter((p) => p.datum);
const kluc = (p) => [p.typ, norm(p.popis), p.typ === 'prijem' ? '' : p.kategoria, p.ucet || '', p.mena || 'CZK'].join('|');

function odhadOpakovania(polozky) {
  const zapisane = polozky.find((p) => p.opakovanie)?.opakovanie;
  if (zapisane) return zapisane;
  if (polozky.length < 2) return 'raz';
  const medzery = polozky.slice(1).map((p, i) => dniMedzi(polozky[i].datum, p.datum)).sort((a, b) => a - b);
  const g = medzery[Math.floor(medzery.length / 2)];
  return g >= 5 && g <= 9 ? 'tyzdenne' : g >= 26 && g <= 35 ? 'mesacne' : g >= 80 && g <= 100 ? 'stvrtrocne' : g >= 350 && g <= 380 ? 'rocne' : 'raz';
}

// Opakovane platby a prijmy: naplanovane riadky s rovnakym nazvom, uctom a kategoriou.
export function serie(data) {
  const skupiny = {};
  for (const p of planovane(data)) (skupiny[kluc(p)] = skupiny[kluc(p)] || []).push(p);
  // dve rozne platby s rovnakym nazvom (napr. dve splatky v ten isty den) sa rozdelia podla sumy
  for (const [k, polozky] of Object.entries(skupiny)) {
    if (new Set(polozky.map((p) => p.datum)).size === polozky.length) continue;
    delete skupiny[k];
    for (const p of polozky) { const ks = `${k}|${p.sumaPovodna || p.suma}`; (skupiny[ks] = skupiny[ks] || []).push(p); }
  }
  return Object.entries(skupiny).map(([k, polozky]) => {
    polozky.sort((a, b) => a.datum.localeCompare(b.datum));
    const buduce = polozky.filter((p) => p.datum >= data.dnes);
    const dalsia = buduce[0] || polozky[polozky.length - 1];
    const id = odhadOpakovania(polozky);
    return { ...dalsia, kluc: k, polozky, buduce, opakovanie: id, den: Math.max(...polozky.map((p) => Number(p.datum.slice(8)))),
      posledna: polozky[polozky.length - 1].datum, naMesiac: dalsia.suma * opakovanie(id).naMesiac, konci: buduce.length <= (id === 'rocne' ? 1 : 2) };
  }).filter((s) => s.opakovanie !== 'raz').sort((a, b) => a.datum.localeCompare(b.datum));
}

const PRAVIDELNE = /predplat|splatk/;
const slovo = (s) => norm(s).replace(/[^a-z ]/g, ' ').split(' ').find((x) => x.length >= 3) || norm(s);

// Mriezka mesiaca. Hotove = vsetky prijate prijmy a zaplatene predplatne, splatky a opakovane platby.
export function kalendarPlatieb(data, rok, mesiac, zoznamSerii) {
  const zaciatok = iso(rok, mesiac, 1).slice(0, 7);
  const nazvy = new Set(zoznamSerii.filter((s) => s.typ === 'vydavok').map((s) => `${norm(s.popis)}|${s.kategoria}`));
  const polozky = planovane(data).filter((p) => p.datum.startsWith(zaciatok)).map((p) => ({ ...p, hotovo: false, meska: p.datum < data.dnes }));
  for (const v of data.vydavkyRok || []) {
    if (v.zaplatene && v.datum?.startsWith(zaciatok) && (PRAVIDELNE.test(norm(v.kategoria)) || nazvy.has(`${norm(v.popis)}|${v.kategoria}`))) polozky.push({ ...v, typ: 'vydavok', hotovo: true });
  }
  for (const p of data.prijmyRok || []) if (p.prijate && p.datum?.startsWith(zaciatok)) polozky.push({ ...p, typ: 'prijem', hotovo: true });
  const dni = Array.from({ length: new Date(rok, mesiac, 0).getDate() }, (_, i) => ({ den: i + 1, datum: iso(rok, mesiac, i + 1), polozky: [] }));
  for (const p of polozky) dni[Number(p.datum.slice(8, 10)) - 1].polozky.push(p);
  for (const d of dni) d.polozky.sort((a, b) => a.hotovo - b.hotovo || b.suma - a.suma);
  const sucet = (typ, hotovo) => polozky.filter((p) => p.typ === typ && p.hotovo === hotovo).reduce((s, p) => s + p.suma, 0);
  return { dni, posun: (new Date(rok, mesiac - 1, 1).getDay() + 6) % 7,
    odide: sucet('vydavok', false), odislo: sucet('vydavok', true), pride: sucet('prijem', false), prislo: sucet('prijem', true) };
}

// Pravidelne vyzerajuce platby z poslednych 45 dni, ktore este nie su naplanovane.
export function navrhy(data, zoznamSerii, skryte = []) {
  const nedavne = [
    ...(data.prijmyRok || []).filter((p) => p.prijate && p.suma >= 10000).map((p) => ({ ...p, typ: 'prijem' })),
    ...(data.vydavkyRok || []).filter((v) => v.zaplatene && PRAVIDELNE.test(norm(v.kategoria))).map((v) => ({ ...v, typ: 'vydavok' })),
  ].filter((p) => p.datum && dniMedzi(p.datum, data.dnes) >= 0 && dniMedzi(p.datum, data.dnes) <= 45);
  const videne = new Set();
  return nedavne.map((p) => ({ ...p, id: `${norm(p.popis)}|${p.sumaPovodna || p.suma}` })).filter((p) => {
    if (videne.has(p.id) || skryte.includes(p.id)) return false;
    videne.add(p.id);
    const suma = p.sumaPovodna || p.suma;
    // uz naplanovane pod podobnym nazvom alebo s rovnakou sumou
    if (planovane(data).some((s) => s.typ === p.typ && (s.mena || 'CZK') === (p.mena || 'CZK') && Math.abs((s.sumaPovodna || s.suma) - suma) < 1)) return false;
    if (zoznamSerii.some((s) => s.typ === p.typ && s.kategoria === p.kategoria && slovo(s.popis) === slovo(p.popis) && Math.abs(s.suma - p.suma) <= p.suma * 0.2)) return false;
    // ten isty obchodnik v rozne dni a s roznou sumou nie je pravidelna platba
    return !nedavne.some((x) => x !== p && slovo(x.popis) === slovo(p.popis) && dniMedzi(p.datum, x.datum) % 7 !== 0 && Math.abs(dniMedzi(p.datum, x.datum)) < 25 && Math.abs(x.suma - p.suma) >= 1);
  }).map((p) => {
    let n = 1;
    while (termin(p.datum, 'mesacne', n) < data.dnes) n++;
    return { ...p, dalsi: termin(p.datum, 'mesacne', n) };
  }).slice(0, 10);
}
