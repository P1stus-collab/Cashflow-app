// Prognoza: minule mesiace = skutocnost, aktualny = co uz odislo + co este caka,
// buduce = naplanovane riadky z hárku, a kde nic nie je, priemer poslednych 3 mesiacov.
import { MESIACE_SKR } from './format';

const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
const stdev = (a) => {
  if (a.length < 2) return 0;
  const m = avg(a);
  return Math.sqrt(avg(a.map((x) => (x - m) ** 2)));
};

export function prognoza(data, horizont = 6, extraMesacne = 0) {
  const { mesiace, majetokCzk, tentoMesiac, rok } = data;
  const cur = tentoMesiac.mesiac; // 1-12

  const historia = mesiace.filter((m) => m.mesiac < cur && (m.prijate > 0 || m.zaplatene > 0)).slice(-3);
  const avgPrijem = avg(historia.map((m) => m.prijate));
  const avgVydavky = avg(historia.map((m) => m.zaplatene));
  const sigma = stdev(historia.map((m) => m.zaplatene)) || avgVydavky * 0.1;
  const poslednePlanovane = [...mesiace].reverse().find((m) => m.vydavkyOcakavane > 0)?.vydavkyOcakavane || 0;

  const mesiacData = (m) => mesiace.find((x) => x.mesiac === m);

  // aktualny mesiac
  const a = mesiacData(cur);
  // odhad podla rozpoctov: kazda kategoria aspon svoj rozpocet (alebo viac, ak sa uz minulo / je naplanovane viac)
  const rozpocty = data.rozpocty || {};
  const podlaKat = { ...(tentoMesiac.kategorie || {}) };
  for (const p of tentoMesiac.cakajuce || []) if (p.typ === 'vydavok') podlaKat[p.kategoria] = (podlaKat[p.kategoria] || 0) + (p.suma || 0);
  const bezRozpoctu = Object.entries(podlaKat).filter(([k]) => !rozpocty[k]).reduce((s, [, v]) => s + v, 0);
  const sRozpoctom = Object.entries(rozpocty).reduce((s, [k, r]) => s + Math.max(r, podlaKat[k] || 0), 0);
  const odhadRozpocty = Object.keys(rozpocty).length ? sRozpoctom + bezRozpoctu : 0;
  const sumaRozpoctov = Object.values(rozpocty).reduce((s, r) => s + r, 0);
  const ocakavaneSpolu = Math.max(a.zaplatene + a.vydavkyOcakavane, avgVydavky, odhadRozpocty) + extraMesacne;
  const podlaRozpoctov = odhadRozpocty > 0 && odhadRozpocty >= Math.max(a.zaplatene + a.vydavkyOcakavane, avgVydavky);
  const zostavaMinut = Math.max(0, ocakavaneSpolu - a.zaplatene);
  const prijmyAktualny = a.prijate + a.prijmyOcakavane;
  let stav = majetokCzk + a.prijmyOcakavane - zostavaMinut;

  const riadky = [];
  // 3 minule mesiace (skutocnost)
  for (let i = 3; i >= 1; i--) {
    const m = cur - i;
    if (m < 1) continue;
    const x = mesiacData(m);
    riadky.push({ label: MESIACE_SKR[m - 1], mesiac: m, rok, prijmy: x.prijate, vydavky: x.zaplatene, typ: 'skutocnost' });
  }
  riadky.push({ label: MESIACE_SKR[cur - 1], mesiac: cur, rok, prijmy: prijmyAktualny, vydavky: ocakavaneSpolu,
    typ: 'aktualny', stav, odchylka: sigma * 0.5, uzZaplatene: a.zaplatene, uzPrijate: a.prijate });

  for (let i = 1; i <= horizont; i++) {
    const abs = cur - 1 + i; // 0-based od januara aktualneho roka
    const m = (abs % 12) + 1;
    const r = rok + Math.floor(abs / 12);
    const x = r === rok ? mesiacData(m) : null;
    const planovane = x ? x.vydavkyOcakavane + x.zaplatene : poslednePlanovane;
    const prijmy = x && x.prijmyOcakavane + x.prijate > 0 ? x.prijmyOcakavane + x.prijate : avgPrijem;
    const vydavky = Math.max(planovane, avgVydavky, sumaRozpoctov) + extraMesacne;
    stav += prijmy - vydavky;
    riadky.push({ label: MESIACE_SKR[m - 1] + (r !== rok ? ` ${String(r).slice(2)}` : ''), mesiac: m, rok: r,
      prijmy, vydavky, typ: 'odhad', stav, odchylka: sigma * Math.sqrt(i + 0.5) });
  }

  const buduce = riadky.filter((x) => x.typ !== 'skutocnost');
  return {
    riadky,
    koniecMesiaca: riadky.find((x) => x.typ === 'aktualny').stav,
    koniec: buduce[buduce.length - 1].stav,
    priemernyPrebytok: avg(buduce.map((x) => x.prijmy - x.vydavky)),
    avgPrijem,
    avgVydavky,
    zostavaMinut,
    ocakavaneSpolu,
    podlaRozpoctov,
  };
}
