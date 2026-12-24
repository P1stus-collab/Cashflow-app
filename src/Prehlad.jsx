import { kc, kedy, datumKratko, MESIACE, povodnaSuma } from './format';
import { PrijmyVydavkyGraf, Legenda } from './charts';
import { prognoza } from './forecast';
import SpravaUctov from './SpravaUctov';

export function Karta({ titulok, akcia, children, className = '' }) {
  return (
    <section className={`karta ${className}`}>
      {(titulok || akcia) && <div className="karta-hlavicka"><h2>{titulok}</h2>{akcia}</div>}
      {children}
    </section>
  );
}

export function PlatbaRiadok({ p, akcia }) {
  const n = kedy(p.datum);
  const poSplatnosti = p.typ === 'vydavok' && !p.zaplatene && p.datum && new Date(p.datum) < new Date(new Date().toDateString());
  return (
    <div className={`platba ${poSplatnosti ? 'po-splatnosti' : ''}`}>
      <div className="platba-datum"><b>{p.datum ? Number(p.datum.slice(8)) : '–'}</b><span>{p.datum ? MESIACE[Number(p.datum.slice(5, 7)) - 1].slice(0, 3) : ''}</span></div>
      <div className="platba-text">
        <b>{p.popis}</b>
        <span>{p.typ === 'prijem' ? `Príjem · ${p.ucet || ''}${povodnaSuma(p)}` : `${p.kategoria}${povodnaSuma(p)}`}{n && !p.zaplatene ? ` · ${poSplatnosti ? 'po splatnosti' : n}` : ''}</span>
      </div>
      <div className="platba-vpravo">
        <div className={`platba-suma ${p.typ === 'prijem' ? 'plus' : ''}`}>{p.typ === 'prijem' ? '+ ' : '− '}{kc(p.suma)}</div>
        {akcia}
      </div>
    </div>
  );
}

export default function Prehlad({ data, onTab, onZapisane }) {
  const pg = prognoza(data, 3);
  const cur = data.tentoMesiac.mesiac;
  const m = data.mesiace[cur - 1];
  const cudzie = data.ucty.filter((u) => u.mena !== 'CZK' && u.suma);
  const vyplata = data.tentoMesiac.cakajuce.find((p) => p.typ === 'prijem');
  const kat = Object.entries(data.tentoMesiac.kategorie).sort((a, b) => b[1] - a[1]);
  const katMax = Math.max(1, ...kat.map((k) => k[1]));
  const minute = m.zaplatene;
  const podiel = Math.min(100, (minute / Math.max(1, pg.ocakavaneSpolu)) * 100);

  return (
    <div className="obsah">
      <div className="kpi-riadok">
        <div className="kpi hlavne">
          <span>Majetok spolu</span>
          <b>{kc(data.majetokCzk)}</b>
          <small>{cudzie.length ? `z toho ${cudzie.map((u) => kc(u.suma, u.mena)).join(' + ')} · ` : ''}koniec mesiaca ≈ {kc(pg.koniecMesiaca)}</small>
        </div>
        <div className="kpi">
          <span>Príjmy – {MESIACE[cur - 1]}</span>
          <b>{kc(m.prijate)}</b>
          <small>{m.prijmyOcakavane > 0 ? `ešte príde ${kc(m.prijmyOcakavane)}${vyplata ? ` (${datumKratko(vyplata.datum)})` : ''}` : 'všetko prijaté'}</small>
        </div>
        <div className="kpi">
          <span>Výdavky – {MESIACE[cur - 1]}</span>
          <b>{kc(minute)} <em>/ {kc(pg.ocakavaneSpolu)}</em></b>
          <div className="progres" role="img" aria-label={`Minuté ${Math.round(podiel)} % z očakávaných`}><div style={{ width: `${podiel}%` }} /></div>
          <small>zaplatené / očakávané spolu{pg.podlaRozpoctov ? ' (podľa rozpočtov)' : ''}</small>
        </div>
        <div className="kpi">
          <span>Do výplaty</span>
          <b>{vyplata ? kedy(vyplata.datum).replace('o ', '') : '—'}</b>
          <small>{vyplata ? `${vyplata.popis} · ${kc(vyplata.suma)}` : 'žiadny očakávaný príjem tento mesiac'}</small>
        </div>
      </div>

      <div className="rad">
        <Karta titulok="Príjmy vs. výdavky" className="siroka" akcia={<button className="link" onClick={() => onTab('prognoza')}>Prognóza →</button>}>
          <Legenda />
          <PrijmyVydavkyGraf riadky={pg.riadky} />
          <div className="mini-staty">
            <div><span>Priemerný prebytok (odhad)</span><b>{kc(pg.priemernyPrebytok)}</b></div>
            <div><span>Majetok o 3 mesiace</span><b>{kc(pg.koniec)}</b></div>
          </div>
        </Karta>
        <Karta titulok="Čaká ťa tento mesiac" akcia={<button className="link" onClick={() => onTab('kalendar')}>Kalendár →</button>}>
          {data.tentoMesiac.cakajuce.length === 0 && <p className="prazdne">Všetko zaplatené 🎉</p>}
          {data.tentoMesiac.cakajuce.slice(0, 5).map((p, i) => <PlatbaRiadok key={i} p={p} />)}
        </Karta>
      </div>

      <div className="rad">
        <Karta titulok={`Kategórie – ${MESIACE[cur - 1]}`} akcia={<button className="link" onClick={() => onTab('kategorie')}>Detail →</button>}>
          {kat.length === 0 && <p className="prazdne">Tento mesiac zatiaľ žiadne výdavky.</p>}
          {kat.map(([k, v]) => (
            <div key={k} className="kategoria">
              <div><span>{k}</span><b>{kc(v)}{data.rozpocty?.[k] ? <small> / {kc(data.rozpocty[k])}</small> : null}</b></div>
              <div className="progres"><div className={data.rozpocty?.[k] && v > data.rozpocty[k] ? 'nad' : ''} style={{ width: `${Math.min(100, (v / (data.rozpocty?.[k] || katMax)) * 100)}%` }} /></div>
            </div>
          ))}
        </Karta>
        <Karta titulok="Účty" akcia={<SpravaUctov data={data} onZmena={(t, err) => onZapisane?.(err)} />}>
          {data.ucty.map((u) => (
            <div key={u.nazov} className="riadok"><span>{u.nazov}{u.mena !== 'CZK' && u.sumaCzk != null ? <small>≈ {kc(u.sumaCzk)}</small> : null}</span><b>{kc(u.suma, u.mena)}</b></div>
          ))}
        </Karta>
        <Karta titulok="Posledné pohyby">
          {data.posledne.slice(0, 6).map((p, i) => (
            <div key={i} className="riadok">
              <span><b>{p.popis}{p.poloziek > 1 ? ` · ${p.poloziek} položiek` : ''}</b><small>{datumKratko(p.datum)} · {p.kategoria}{p.zdroj && p.zdroj !== p.kategoria ? ` · ${p.zdroj}` : ''}</small></span>
              <b>− {kc(p.suma)}</b>
            </div>
          ))}
        </Karta>
      </div>
    </div>
  );
}
