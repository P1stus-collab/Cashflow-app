import { useState } from 'react';
import { prognoza } from './forecast';
import { kc, MESIACE } from './format';
import { MajetokGraf, PrijmyVydavkyGraf, Legenda } from './charts';
import { Karta } from './Prehlad';
import Pas from './Pas';

export default function Prognoza({ data }) {
  const [horizont, setHorizont] = useState(6);
  const [extra, setExtra] = useState(0);
  const pg = prognoza(data, horizont, extra);
  const zaklad = prognoza(data, horizont, 0);
  const buduce = pg.riadky.filter((r) => r.typ !== 'skutocnost');
  const posledny = buduce[buduce.length - 1];
  const body = [
    { label: 'dnes', stav: data.majetokCzk, odchylka: 0, popis: 'Dnes' },
    ...buduce.map((r) => ({ label: r.label, stav: r.stav, odchylka: r.odchylka, popis: `Koniec mesiaca ${MESIACE[r.mesiac - 1]} ${r.rok}` })),
  ];

  return (
    <div className="obsah">
      <Pas popis="Odhad majetku">
        <div className="pas-hore">
          <div className="pas-cislo">
            <span>Majetok koncom {MESIACE[posledny.mesiac - 1]} {posledny.rok}</span>
            <b>{kc(posledny.stav)}</b>
          </div>
          <div className="segment pas-vpravo" role="group" aria-label="Horizont">
            {[3, 6, 12].map((h) => (
              <button key={h} aria-pressed={horizont === h} onClick={() => setHorizont(h)}>{h} mes.</button>
            ))}
          </div>
        </div>
        <p>Odhad z naplánovaných platieb a tvojich priemerov. Rozpätie je <b>{kc(posledny.stav - posledny.odchylka)}</b> až <b>{kc(posledny.stav + posledny.odchylka)}</b> podľa toho, koľko minieš na variabilných výdavkoch.</p>
      </Pas>

      <div className="rad">
        <Karta titulok="Vývoj majetku" className="siroka">
          <MajetokGraf body={body} />
        </Karta>
        <Karta titulok="Čo ak…">
          <label className="pole">
            <span className="pole-riadok"><span>Nový mesačný výdavok</span><b>{kc(extra)}</b></span>
            <input type="range" min="0" max="20000" step="500" value={extra} onChange={(e) => setExtra(Number(e.target.value))} />
          </label>
          <p className="popis">
            {extra === 0
              ? 'Posuň a uvidíš, čo by s tvojím majetkom spravil nový pravidelný výdavok (auto, nájom, predplatné…).'
              : <>Koncom obdobia by si mal <b>{kc(posledny.stav)}</b>, teda o <b>{kc(zaklad.koniec - pg.koniec)}</b> menej.</>}
          </p>
          <div className="riadok"><span>Priemerný príjem (3 mes.)</span><b>{kc(pg.avgPrijem)}</b></div>
          <div className="riadok"><span>Priemerné výdavky (3 mes.)</span><b>{kc(pg.avgVydavky)}</b></div>
          <div className="riadok"><span>Mesačný prebytok (odhad)</span><b>{kc(pg.priemernyPrebytok)}</b></div>
        </Karta>
      </div>

      <Karta titulok="Príjmy a výdavky po mesiacoch">
        <Legenda />
        <PrijmyVydavkyGraf riadky={pg.riadky} />
        <div className="tabulka-obal">
          <table>
            <thead><tr><th>Mesiac</th><th>Príjmy</th><th>Výdavky</th><th>Rozdiel</th><th>Majetok</th></tr></thead>
            <tbody>
              {pg.riadky.map((r, i) => (
                <tr key={i} className={r.typ}>
                  <td>{MESIACE[r.mesiac - 1]} {r.rok !== data.rok ? r.rok : ''}<small>{r.typ === 'skutocnost' ? 'skutočnosť' : r.typ === 'aktualny' ? 'tento mesiac' : 'odhad'}</small></td>
                  <td>{kc(r.prijmy)}</td>
                  <td>{kc(r.vydavky)}</td>
                  <td>{kc(r.prijmy - r.vydavky)}</td>
                  <td>{r.stav != null ? kc(r.stav) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="popis">Ako sa počíta odhad: budúce mesiace berú naplánované riadky z hárku (výplata, nájom, splátky). Variabilné výdavky sú priemer posledných 3 mesiacov. Kde v hárku nič nie je, použije sa priemer.</p>
      </Karta>
    </div>
  );
}
