import { useId } from 'react';

// Sklenene poháre pre sporiace ciele. Vzhlad si vyberá používateľ (tvar, farba, ikona, štítok, hladina).

export const TVARY = {
  klasicky: {
    nazov: 'Klasický',
    telo: 'M36 24 H84 V33 C102 37 110 46 110 60 V138 C110 149 102 156 90 156 H30 C18 156 10 149 10 138 V60 C10 46 18 37 36 33 Z',
    odlesk: 'M20 64 C20 54 24 48 30 45 M20 76 V128',
    veko: <><rect x="30" y="8" width="60" height="16" rx="4" fill="#4A505A" /><rect x="30" y="8" width="60" height="5" rx="2" fill="#6B717C" /></>,
  },
  zavaranina: {
    nazov: 'Zaváranina',
    telo: 'M24 30 H96 V40 C104 42 108 48 108 56 V142 C108 150 102 156 94 156 H26 C18 156 12 150 12 142 V56 C12 48 16 42 24 40 Z',
    odlesk: 'M22 60 V134',
    veko: <><rect x="20" y="10" width="80" height="20" rx="3" fill="#B08A3E" /><path d="M20 15 H100 M20 20 H100 M20 25 H100" stroke="#8E6D2A" strokeWidth="1.5" /></>,
  },
  flasa: {
    nazov: 'Fľaša',
    telo: 'M50 14 H70 V40 C70 50 100 54 100 76 V144 C100 151 95 156 88 156 H32 C25 156 20 151 20 144 V76 C20 54 50 50 50 40 Z',
    odlesk: 'M30 82 V134',
    veko: <rect x="47" y="2" width="26" height="14" rx="3" fill="#A97C50" />,
  },
  gula: {
    nazov: 'Guľatý',
    telo: 'M40 24 H80 V36 C102 42 114 62 114 92 C114 130 92 156 60 156 C28 156 6 130 6 92 C6 62 18 42 40 36 Z',
    odlesk: 'M18 70 C14 82 14 104 20 120',
    veko: <><rect x="34" y="10" width="52" height="15" rx="4" fill="#4A505A" /><rect x="34" y="10" width="52" height="5" rx="2" fill="#6B717C" /></>,
  },
};

export const IKONY = {
  lietadlo: { nazov: 'Cestovanie', d: 'M21 3L3 10.5l7 2.5 2.5 7L21 3z M10 13l4-4' },
  notebook: { nazov: 'Elektronika', d: 'M4 6h16v10H4z M2 19h20' },
  stit: { nazov: 'Rezerva', d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' },
  auto: { nazov: 'Auto', d: 'M3 16v-4l2-5h14l2 5v4z M5 16v3 M19 16v3 M7 12.5h2 M15 12.5h2' },
  dom: { nazov: 'Bývanie', d: 'M3 11l9-7 9 7v9H3z M9 20v-6h6v6' },
  darcek: { nazov: 'Darček', d: 'M4 11h16v9H4z M3 7h18v4H3z M12 7v13 M12 7C10 3 6 4 7.5 7 M12 7c2-4 6-3 4.5 0' },
  srdce: { nazov: 'Srdce', d: 'M12 20s-8-5-8-10a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 5-8 10-8 10z' },
  hviezda: { nazov: 'Hviezda', d: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z' },
};

export const FARBY = [
  { nazov: 'Tyrkysová', farba: '#0F8A7E' },
  { nazov: 'Modrá', farba: '#1D4ED8' },
  { nazov: 'Fialová', farba: '#6D4AE0' },
  { nazov: 'Oranžová', farba: '#C2410C' },
  { nazov: 'Ružová', farba: '#BE185D' },
  { nazov: 'Zelená', farba: '#3F7D20' },
  { nazov: 'Zlatá', farba: '#A16207' },
  { nazov: 'Grafitová', farba: '#3A404A' },
];

export const HLADINY = [['vlny', 'Vlny'], ['bublinky', 'Bublinky'], ['hladka', 'Hladká']];

// svetlejsi odtien pre hladinu (zmiesane s bielou)
export function svetlejsia(hex, k = 0.55) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#C9CED6';
  const n = parseInt(m[1], 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// predvoleny vzhlad podla poradia cielu, aby kazdy pohar bol iny
export function predvolenyVzhlad(i = 0) {
  return { tvar: 'klasicky', farba: FARBY[i % FARBY.length].farba, ikona: '', stitok: '', hladina: 'vlny', ukaz: 'percenta' };
}

export function vzhladCiela(c, i) {
  const v = { ...predvolenyVzhlad(i), ...(c?.vzhlad || {}) };
  if (!TVARY[v.tvar]) v.tvar = 'klasicky';
  if (!/^#[0-9a-f]{6}$/i.test(v.farba)) v.farba = predvolenyVzhlad(i).farba;
  if (v.ikona && !IKONY[v.ikona]) v.ikona = '';
  return v;
}

const kratkaSuma = (n) => (n >= 10000 ? `${Math.round(n / 1000)} tis.` : Math.round(n).toLocaleString('sk-SK'));

export default function Pohar({ pct = 0, vzhlad, sirka = 130, suma = 0, popis }) {
  const id = `p${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const v = vzhlad || predvolenyVzhlad();
  const t = TVARY[v.tvar] || TVARY.klasicky;
  const tmava = v.farba, svetla = svetlejsia(v.farba);
  const p = Math.max(0, Math.min(100, pct));
  const y = 156 - (p / 100) * 110;
  const ikonaY = v.tvar === 'flasa' ? 104 : 100;
  const ukazText = v.ukaz === 'suma' ? kratkaSuma(suma) : v.ukaz === 'nic' ? '' : `${Math.round(pct)} %`;
  const textY = v.ikona ? 144 : 112;
  const textFarba = p >= (v.ikona ? 12 : 45) ? '#FFFFFF' : '#14161A';
  return (
    <svg className="pohar" role="img" aria-label={popis || `Naplnené na ${Math.round(pct)} %`} width={sirka} height={Math.round(sirka * 4 / 3)} viewBox="0 0 120 160">
      <defs><clipPath id={id}><path d={t.telo} /></clipPath></defs>
      <path d={t.telo} fill="#EEF3FA" />
      {p > 0 && (
        <g clipPath={`url(#${id})`} className="pohar-tekutina">
          {v.hladina === 'vlny' ? <>
            <path className="vlna-zadna" d={`M-70 ${y - 3} q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V170 H-70 Z`} fill={svetla} />
            <path className="vlna-predna" d={`M-70 ${y} q15 6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V170 H-70 Z`} fill={tmava} />
          </> : <>
            <rect x="-10" y={y - 3} width="140" height="5" fill={svetla} />
            <rect x="-10" y={y + 1} width="140" height="180" fill={tmava} />
          </>}
          {v.hladina !== 'hladka' && [[40, 24, 3, 0.5], [74, 14, 2, 0.5], [58, 34, 2.5, 0.4], ...(v.hladina === 'bublinky' ? [[84, 30, 3.5, 0.35], [30, 40, 2, 0.4]] : [])].map(([cx, dy, r, o], i) => (
            <circle key={i} className="bublina" cx={cx} cy={Math.min(y + dy, 150)} r={r} fill="#FFFFFF" opacity={o} style={{ animationDelay: `${i * 0.7}s` }} />
          ))}
        </g>
      )}
      <path d={t.telo} fill="none" stroke="#9AA3B2" strokeWidth="2.5" />
      <path d={t.odlesk} fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.75" />
      {t.veko}
      {v.stitok && <>
        <rect x="26" y="58" width="68" height="18" rx="4" fill="#FFFFFF" stroke={tmava} strokeWidth="1.5" />
        <text x="60" y="71" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="10" fill="#14161A">{v.stitok.slice(0, 12)}</text>
      </>}
      {v.ikona && IKONY[v.ikona] && <>
        <circle cx="60" cy={ikonaY} r="14" fill="#FFFFFF" stroke={tmava} strokeWidth="2" />
        <g transform={`translate(51 ${ikonaY - 9}) scale(0.75)`} fill="none" stroke={tmava} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={IKONY[v.ikona].d} /></g>
      </>}
      {ukazText && <text x="60" y={textY} textAnchor="middle" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize={v.ikona || v.ukaz === 'suma' ? 17 : 24} fill={textFarba}>{ukazText}</text>}
    </svg>
  );
}
