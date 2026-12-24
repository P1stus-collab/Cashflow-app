import { kc, kedy, datumKratko, MESIACE, povodnaSuma } from './format';
import { PrijmyVydavkyGraf, Legenda } from './charts';
import { prognoza } from './forecast';
import SpravaUctov from './SpravaUctov';
import Znak from './Znak';
import Pas, { Bilancia } from './Pas';
import { farbyKategorii } from './Kategorie';

export function Karta({ titulok, akcia, children, className = '' }) {
  return (
    <section className={`karta ${className}`}>
      {(titulok || akcia) && <div className="karta-hlavicka"><h2>{titulok}</h2>{akcia}</div>}
      {children}
    </section>
  );
}

export function PlatbaRiadok({ p, farby, akcia }) {
  const n = kedy(p.datum);
  const poSplatnosti = p.typ === 'vydavok' && !p.zaplatene && p.datum && new Date(p.datum) < new Date(new Date().toDateString());
  return (
    <div className={`platba${p.zaplatene ? '' : ' caka'}`}>
      <Znak p={{ typ: p.typ, popis: p.popis, kategoria: p.kategoria, meska: poSplatnosti }} farby={farby} />
      <div className="platba-text">
        <b>{p.popis}</b>
        <span>{datumKratko(p.datum)}{n && !p.zaplatene ? <>, {poSplatnosti ? <em>po splatnosti</em> : n}</> : p.kategoria ? `, ${p.kategoria}` : ''}{povodnaSuma(p)}</span>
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
  const farby = farbyKategorii(data);
  const zostava = Math.max(0, pg.ocakavaneSpolu - m.zaplatene);
  const max = Math.max(m.prijate + m.prijmyOcakavane, m.zaplatene + zostava);

  return (
    <div className="obsah">
      <Pas popis="Majetok a tento mesiac">
        <div className="pas-hore">
          <div className="pas-cislo">
            <span>Majetok spolu</span>
            <b>{kc(data.majetokCzk)}</b>
            {cudzie.length > 0 && <small>z toho {cudzie.map((u) => kc(u.suma, u.mena)).join(' + ')}</small>}
          </div>
          {vyplata && (
            <div className="pas-cislo pas-vpravo">
              <span>Najbližší príjem</span>
              <b>{kedy(vyplata.datum)}</b>
              <small>{vyplata.popis}, {kc(vyplata.suma)}</small>
            </div>
          )}
        </div>
        <Bilancia nazov="Príjmy" hotove={m.prijate} caka={m.prijmyOcakavane} max={max} druh="prijem" slovo="prišlo" />
        <Bilancia nazov="Výdavky" hotove={m.zaplatene} caka={zostava} max={max} druh="vydavok" slovo="zaplatené" />
        <p>Šrafovaná časť je odhad do konca mesiaca{pg.podlaRozpoctov ? ' podľa rozpočtov' : ''}. Vtedy budeš mať približne <b>{kc(pg.koniecMesiaca)}</b></p>
      </Pas>

      <div className="rad">
        <Karta titulok="Príjmy vs. výdavky" className="siroka" akcia={<button className="link" onClick={() => onTab('prognoza')}>Prognóza</button>}>
          <Legenda />
          <PrijmyVydavkyGraf riadky={pg.riadky} />
          <div className="mini-staty">
            <div><span>Priemerný prebytok (odhad)</span><b>{kc(pg.priemernyPrebytok)}</b></div>
            <div><span>Majetok o 3 mesiace</span><b>{kc(pg.koniec)}</b></div>
          </div>
        </Karta>
        <Karta titulok="Čaká ťa tento mesiac" akcia={<button className="link" onClick={() => onTab('kalendar')}>Kalendár</button>}>
          {data.tentoMesiac.cakajuce.length === 0 && <p className="prazdne">Všetko zaplatené 🎉</p>}
          {data.tentoMesiac.cakajuce.slice(0, 5).map((p, i) => <PlatbaRiadok key={i} p={p} farby={farby} />)}
        </Karta>
      </div>

      <div className="rad">
        <Karta titulok={`Kategórie – ${MESIACE[cur - 1]}`} akcia={<button className="link" onClick={() => onTab('kategorie')}>Detail</button>}>
          {kat.length === 0 && <p className="prazdne">Tento mesiac zatiaľ žiadne výdavky.</p>}
          {kat.map(([k, v]) => {
            const rozpocet = data.rozpocty?.[k];
            const nad = rozpocet && v > rozpocet;
            return (
              <div key={k} className="polozka">
                <Znak p={{ popis: k, kategoria: k }} farby={farby} />
                <div className="kategoria">
                  <div><span>{k}</span><b>{kc(v)}{rozpocet ? <small> / {kc(rozpocet)}</small> : null}</b></div>
                  <div className="progres"><div style={{ width: `${Math.min(100, (v / (rozpocet || katMax)) * 100)}%`, background: farby(k) }} /></div>
                  {nad ? <small className="prekrocene">prekročené o {kc(v - rozpocet)}</small> : null}
                </div>
              </div>
            );
          })}
        </Karta>
        <Karta titulok="Účty" akcia={<SpravaUctov data={data} onZmena={(t, err) => onZapisane?.(err)} />}>
          {data.ucty.map((u) => (
            <div key={u.nazov} className="riadok"><span>{u.nazov}{u.mena !== 'CZK' && u.sumaCzk != null ? <small>≈ {kc(u.sumaCzk)}</small> : null}</span><b>{kc(u.suma, u.mena)}</b></div>
          ))}
        </Karta>
        <Karta titulok="Posledné pohyby">
          {data.posledne.slice(0, 6).map((p, i) => (
            <div key={i} className="polozka">
              <Znak p={{ popis: p.popis, kategoria: p.kategoria }} farby={farby} />
              <span><b>{p.popis}</b><small>{datumKratko(p.datum)}, {p.kategoria}{p.poloziek > 1 ? `, ${p.poloziek} položiek` : ''}</small></span>
              <b>− {kc(p.suma)}</b>
            </div>
          ))}
        </Karta>
      </div>
    </div>
  );
}
