import { useLayoutEffect, useRef, useState } from 'react';

// skutocna sirka grafu -> pismo ostane 12 px aj na mobile
function useSirka() {
  const ref = useRef(null);
  const [w, setW] = useState(640);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(Math.max(280, Math.round(el.getBoundingClientRect().width)));
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
import { kc, MESIACE } from './format';

export const FARBA_PRIJEM = '#2563EB';
export const FARBA_VYDAVOK = '#EA580C';

function niceMax(v) {
  if (v <= 0) return 1000;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const k of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (k * p >= v) return k * p;
  return 10 * p;
}
const tis = (v) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)} tis.` : String(Math.round(v)));

// stlpec s 4px zaoblenim len hore, ukotveny na nulovej osi
function barPath(x, y, w, h, r = 4) {
  if (h <= 0) return '';
  r = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

export function Legenda({ odhad = true }) {
  return (
    <div className="legenda">
      <span><i style={{ background: FARBA_PRIJEM }} />Príjmy</span>
      <span><i style={{ background: FARBA_VYDAVOK }} />Výdavky</span>
      {odhad && <span><i className="vzor" />Odhad</span>}
    </div>
  );
}

export function PrijmyVydavkyGraf({ riadky, vyska = 240 }) {
  const [hover, setHover] = useState(null);
  const [ref, W] = useSirka();
  const H = W < 500 ? Math.min(vyska, 200) : vyska, L = 48, R = 4, T = 12, B = 28;
  const max = niceMax(Math.max(...riadky.flatMap((r) => [r.prijmy, r.vydavky])) * 1.05);
  const y = (v) => T + (H - T - B) * (1 - v / max);
  const gw = (W - L - R) / riadky.length;
  const bw = Math.max(4, Math.min(26, gw * 0.32));
  const kazdyDruhy = gw < 44;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => k * max);
  const h = hover != null ? riadky[hover] : null;

  return (
    <div className="graf" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Graf príjmov a výdavkov po mesiacoch">
        <defs>
          {[['p', FARBA_PRIJEM], ['v', FARBA_VYDAVOK]].map(([id, c]) => (
            <pattern key={id} id={`hatch-${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill={c} fillOpacity="0.28" />
              <line x1="0" y1="0" x2="0" y2="6" stroke={c} strokeWidth="2.2" />
            </pattern>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#E6E8EC" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="osa">{tis(t)}</text>
          </g>
        ))}
        {riadky.map((r, i) => {
          const cx = L + gw * i + gw / 2;
          const odh = r.typ === 'odhad';
          return (
            <g key={i}>
              {r.typ === 'aktualny' && <rect x={cx - gw / 2 + 2} y={T} width={gw - 4} height={H - T - B} rx="6" fill="#EEF3FF" />}
              {hover === i && <rect x={cx - gw / 2 + 2} y={T} width={gw - 4} height={H - T - B} rx="6" fill="#00000008" />}
              <path d={barPath(cx - bw - 1, y(r.prijmy), bw, y(0) - y(r.prijmy))} fill={odh ? 'url(#hatch-p)' : FARBA_PRIJEM} />
              <path d={barPath(cx + 1, y(r.vydavky), bw, y(0) - y(r.vydavky))} fill={odh ? 'url(#hatch-v)' : FARBA_VYDAVOK} />
              {(!kazdyDruhy || r.typ === 'aktualny' || (i % 2 === riadky.findIndex((x) => x.typ === 'aktualny') % 2)) && (
                <text x={cx} y={H - 8} textAnchor="middle" className={r.typ === 'aktualny' ? 'osa aktivna' : 'osa'}>{gw < 56 ? r.label.split(' ')[0] : r.label}</text>
              )}
              <rect x={cx - gw / 2} y={0} width={gw} height={H} fill="transparent"
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)} />
            </g>
          );
        })}
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="#B7BCC5" />
      </svg>
      {h && (
        <div className="tooltip" style={{ left: `${Math.min(Math.max(L + gw * hover + gw / 2, 110), W - 110)}px` }}>
          <b>{MESIACE[h.mesiac - 1]} {h.rok}</b>
          <span className="tt-typ">{h.typ === 'skutocnost' ? 'skutočnosť' : h.typ === 'aktualny' ? 'tento mesiac (vrátane očakávaných)' : 'odhad'}</span>
          <span><i style={{ background: FARBA_PRIJEM }} />Príjmy <b>{kc(h.prijmy)}</b></span>
          <span><i style={{ background: FARBA_VYDAVOK }} />Výdavky <b>{kc(h.vydavky)}</b></span>
          <span>Rozdiel <b>{kc(h.prijmy - h.vydavky)}</b></span>
        </div>
      )}
    </div>
  );
}

export function MajetokGraf({ body, vyska = 200 }) {
  // body: [{label, stav, odchylka, popis}]
  const [hover, setHover] = useState(null);
  const [ref, W] = useSirka();
  const H = vyska, L = 52, R = 24, T = 12, B = 28;
  const krok = (W - L - R) / Math.max(1, body.length - 1);
  const hi = Math.max(...body.map((b) => b.stav + (b.odchylka || 0)));
  const lo = Math.min(...body.map((b) => b.stav - (b.odchylka || 0)));
  const pad = (hi - lo) * 0.1 || 1000;
  const min = Math.max(0, lo - pad), max = hi + pad;
  const x = (i) => L + ((W - L - R) * i) / Math.max(1, body.length - 1);
  const y = (v) => T + (H - T - B) * (1 - (v - min) / (max - min));
  const line = body.map((b, i) => `${i ? 'L' : 'M'}${x(i)},${y(b.stav)}`).join('');
  const band = body.map((b, i) => `${i ? 'L' : 'M'}${x(i)},${y(b.stav + (b.odchylka || 0))}`).join('') +
    [...body].reverse().map((b, j) => `L${x(body.length - 1 - j)},${y(b.stav - (b.odchylka || 0))}`).join('') + 'Z';
  const ticks = [0, 1 / 3, 2 / 3, 1].map((k) => min + k * (max - min));
  const h = hover != null ? body[hover] : null;

  return (
    <div className="graf" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Odhad vývoja majetku">
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#E6E8EC" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="osa">{tis(t)}</text>
          </g>
        ))}
        <path d={band} fill={FARBA_PRIJEM} fillOpacity="0.1" />
        <path d={line} fill="none" stroke={FARBA_PRIJEM} strokeWidth="2" strokeDasharray="6 4" />
        {body.map((b, i) => (krok >= 44 || i % 2 === 0 || i === body.length - 1) && !(krok < 44 && i === body.length - 2 && i % 2 === 0) && (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === body.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'} className="osa">{krok < 56 ? b.label.split(' ')[0] : b.label}</text>
        ))}
        {h && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="#8A909A" strokeDasharray="3 3" />}
        {body.map((b, i) => (
          <circle key={i} cx={x(i)} cy={y(b.stav)} r={i === 0 || hover === i ? 5 : 3.5} fill={i === 0 ? FARBA_PRIJEM : '#fff'} stroke={FARBA_PRIJEM} strokeWidth="2" />
        ))}
        {body.map((b, i) => (
          <rect key={i} x={x(i) - krok / 2} y={0} width={krok} height={H}
            fill="transparent" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onClick={() => setHover(hover === i ? null : i)} />
        ))}
      </svg>
      {h && (
        <div className="tooltip" style={{ left: `${Math.min(Math.max(x(hover), 110), W - 110)}px` }}>
          <b>{h.popis}</b>
          <span>Majetok <b>{kc(h.stav)}</b></span>
          {h.odchylka > 0 && <span className="tt-typ">rozpätie {kc(h.stav - h.odchylka)} – {kc(h.stav + h.odchylka)}</span>}
        </div>
      )}
    </div>
  );
}

// Kolacovy (prstencovy) graf vydavkov podla kategorii. Klik na vysek vyberie kategoriu.
export function KolacGraf({ polozky, stred, podStred, vybrana, onVyber, velkost = 280 }) {
  const [hover, setHover] = useState(null);
  const spolu = polozky.reduce((s, p) => s + p.suma, 0);
  const R = 70, O = 2 * Math.PI * R, MEDZERA = polozky.length > 1 ? 2 : 0;
  let posun = 0;
  const aktivna = hover ?? vybrana;
  const akt = polozky.find((p) => p.nazov === aktivna);
  return (
    <div className="kolac" style={{ maxWidth: velkost }}>
      <svg viewBox="0 0 180 180" role="img" aria-label={`Výdavky podľa kategórií: ${polozky.slice(0, 4).map((p) => `${p.nazov} ${Math.round((p.suma / (spolu || 1)) * 100)} %`).join(', ')}`}>
        <circle cx="90" cy="90" r={R} fill="none" stroke="#EDEEF1" strokeWidth="30" />
        {spolu > 0 && polozky.map((p) => {
          const L = (p.suma / spolu) * O;
          const dl = Math.max(L - MEDZERA, 0.6);
          const el = (
            <circle key={p.nazov} cx="90" cy="90" r={R} fill="none" stroke={p.farba} strokeWidth={aktivna === p.nazov ? 36 : 30}
              strokeDasharray={`${dl} ${O - dl}`} strokeDashoffset={-posun} transform="rotate(-90 90 90)"
              opacity={aktivna && aktivna !== p.nazov ? 0.35 : 1} className="kolac-vysek"
              onMouseEnter={() => setHover(p.nazov)} onMouseLeave={() => setHover(null)}
              onClick={() => onVyber?.(vybrana === p.nazov ? null : p.nazov)} />
          );
          posun += L;
          return el;
        })}
        <text x="90" y="88" textAnchor="middle" className="kolac-suma">{akt ? kc(akt.suma) : stred}</text>
        <text x="90" y="106" textAnchor="middle" className="kolac-pod">{akt ? `${akt.nazov} · ${Math.round((akt.suma / (spolu || 1)) * 100)} %` : podStred}</text>
      </svg>
    </div>
  );
}
