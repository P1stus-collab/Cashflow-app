import { MESIACE, MESIACE_SKR } from './format';

// Vyber obdobia pre kategorie: predvolby, posun sipkami, vlastny rozsah a "od vyplaty do vyplaty".
export const PREDVOLBY = [
  { id: 'mesiac', nazov: 'Tento mesiac' },
  { id: 'minuly', nazov: 'Minulý mesiac' },
  { id: '3m', nazov: '3 mesiace' },
  { id: 'rok', nazov: 'Tento rok' },
  { id: 'vyplata', nazov: 'Od výplaty' },
  { id: 'vlastne', nazov: 'Vlastné' },
];

export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const den = (y, m, d) => new Date(y, m, d);
const koniecMesiaca = (y, m) => new Date(y, m + 1, 0);
const DEN_MS = 86400000;

export function dniMedzi(od, d) {
  return Math.round((d - od) / DEN_MS) + 1;
}

const kratko = (d) => `${d.getDate()}. ${MESIACE_SKR[d.getMonth()]}`;

// stav: { druh: 'mesiac'|'3m'|'rok'|'vyplata'|'vlastne', posun: 0, od, do }
export function rozsah(stav, dnes, rok, denVyplaty) {
  const { druh, posun = 0 } = stav;
  const y0 = dnes.getFullYear(), m0 = dnes.getMonth();
  if (druh === 'mesiac') {
    const z = den(y0, m0 + posun, 1);
    const k = koniecMesiaca(z.getFullYear(), z.getMonth());
    return { od: z, do: k, mesiacov: 1, nazov: `${MESIACE[z.getMonth()]} ${z.getFullYear()}` };
  }
  if (druh === '3m') {
    const k = koniecMesiaca(y0, m0 + posun * 3);
    const z = den(k.getFullYear(), k.getMonth() - 2, 1);
    return { od: z, do: k, mesiacov: 3, nazov: `${MESIACE_SKR[z.getMonth()]} – ${MESIACE_SKR[k.getMonth()]} ${k.getFullYear()}` };
  }
  if (druh === 'rok') {
    const r = rok + posun;
    return { od: den(r, 0, 1), do: den(r, 11, 31), mesiacov: 12, nazov: `rok ${r}` };
  }
  if (druh === 'vyplata') {
    const dv = Math.min(28, Math.max(1, denVyplaty || 15));
    const zac = dnes.getDate() >= dv ? den(y0, m0 + posun, dv) : den(y0, m0 - 1 + posun, dv);
    const k = new Date(zac.getFullYear(), zac.getMonth() + 1, dv - 1);
    return { od: zac, do: k, mesiacov: 1, nazov: `${kratko(zac)} – ${kratko(k)} ${k.getFullYear()}` };
  }
  // vlastne
  const od = stav.od ? new Date(`${stav.od}T00:00`) : den(y0, m0, 1);
  let d = stav.do ? new Date(`${stav.do}T00:00`) : koniecMesiaca(y0, m0);
  if (d < od) d = od;
  const dni = dniMedzi(od, d);
  return { od, do: d, mesiacov: Math.max(dni / 30.44, 1 / 30.44), nazov: `${kratko(od)} – ${kratko(d)} ${d.getFullYear()}` };
}

// rovnako dlhe obdobie tesne pred vybranym (na porovnanie)
export function predosle(r) {
  const dni = dniMedzi(r.od, r.do);
  const k = new Date(r.od.getTime() - DEN_MS);
  if (r.od.getDate() === 1 && r.do.getDate() === koniecMesiaca(r.do.getFullYear(), r.do.getMonth()).getDate()) {
    const mes = (r.do.getFullYear() - r.od.getFullYear()) * 12 + r.do.getMonth() - r.od.getMonth() + 1;
    return { od: den(r.od.getFullYear(), r.od.getMonth() - mes, 1), do: k };
  }
  return { od: new Date(k.getTime() - (dni - 1) * DEN_MS), do: k };
}

// platby (vydavkyRok) v rozsahu; platba bez datumu sa berie podla mesiaca
export function vRozsahu(polozky, r, rok) {
  const od = iso(r.od), d = iso(r.do);
  return polozky.filter((p) => {
    if (p.datum) return p.datum >= od && p.datum <= d;
    if (!p.mesiac) return false;
    const z = iso(den(rok, p.mesiac - 1, 1)), k = iso(koniecMesiaca(rok, p.mesiac - 1));
    return z <= d && k >= od;
  });
}

// ma appka data pre cele obdobie? (n8n posiela len aktualny rok)
export function mimoDat(r, rok) {
  return r.od.getFullYear() < rok || r.do.getFullYear() > rok;
}

// den vyplaty: najcastejsi den najvacsieho prijmu, inak 15.
export function odhadniDenVyplaty(prijmy) {
  const p = (prijmy || []).filter((x) => x.datum);
  if (!p.length) return 15;
  const max = Math.max(...p.map((x) => x.suma));
  const velke = p.filter((x) => x.suma >= max * 0.6);
  const pocty = {};
  for (const x of velke) { const dd = Math.min(28, Number(x.datum.slice(8, 10))); pocty[dd] = (pocty[dd] || 0) + 1; }
  return Number(Object.entries(pocty).sort((a, b) => b[1] - a[1])[0][0]) || 15;
}
