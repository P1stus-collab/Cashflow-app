import { useEffect, useState } from 'react';
import { kc, kcZnamienko, MESIACE } from './format';
import { TokGraf, MajetokHistoriaGraf } from './charts';
import { tokPenazi, kalendar, vyvojMajetku, skladbaMajetku } from './grafy-data';
import { farbyKategorii } from './Kategorie';
import { Karta } from './Prehlad';
import Prognoza from './Prognoza';
import Investicie from './Investicie';
import Pas, { Bilancia } from './Pas';

const POHLADY = [
  { id: 'tok', nazov: 'Tok' },
  { id: 'kalendar', nazov: 'Kalendár' },
  { id: 'majetok', nazov: 'Majetok' },
  { id: 'investicie', nazov: 'Investície' },
  { id: 'prognoza', nazov: 'Prognóza' },
];

function useMobil() {
  const q = '(max-width: 860px)';
  const [m, setM] = useState(() => matchMedia(q).matches);
  useEffect(() => {
    const mq = matchMedia(q);
    const f = () => setM(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return m;
}

// Na PC su grafy pod sebou na jednej stranke, na mobile sa prepinaju.
export default function Grafy({ data, pohlad: adresa, onTab }) {
  const mobil = useMobil();
  const teraz = data.tentoMesiac.mesiac;
  const [graf, setGraf] = useState('tok');
  const [mesiac, setMesiac] = useState(teraz);
  // Prognoza a Investicie maju vlastnu adresu; Investicie vidi len ten, kto ma pripojeneho brokera
  const prognoza = adresa === 'prognoza', investicie = adresa === 'investicie' && !!data.investicie;
  const pohlad = prognoza ? 'prognoza' : investicie ? 'investicie' : graf;
  const vyber = (id) => {
    const vlastna = id === 'prognoza' || id === 'investicie';
    if (!vlastna) setGraf(id);
    const ciel = vlastna ? id : 'grafy';
    if (ciel !== adresa) onTab(ciel);
  };
  const volby = (mobil ? POHLADY : [{ id: 'tok', nazov: 'Grafy' }, ...POHLADY.slice(3)]).filter((v) => v.id !== 'investicie' || data.investicie);
  const vidno = (id) => !prognoza && !investicie && (!mobil || graf === id);
  const farby = farbyKategorii(data);

  return (
    <>
      <div className="obsah grafy-hlavicka">
        <div className={`segment${mobil && volby.length > 4 ? ' tesny' : ''}`} role="group" aria-label="Druh grafu">
          {volby.map((v) => <button key={v.id} aria-pressed={pohlad === v.id || (!mobil && v.id === 'tok' && pohlad === graf)} onClick={() => vyber(v.id)}>{v.nazov}</button>)}
        </div>
      </div>
      {prognoza ? <Prognoza data={data} /> : investicie ? <Investicie inv={data.investicie} /> : !data.vydavkyRok ? (
        <div className="obsah"><Karta><p className="prazdne">Na grafy treba novšiu verziu n8n workflow.</p></Karta></div>
      ) : (
        <div className="obsah">
          {(vidno('tok') || vidno('kalendar')) && <PasMesiaca data={data} mesiac={mesiac} setMesiac={setMesiac} />}
          {vidno('tok') && <Tok data={data} mesiac={mesiac} farby={farby} />}
          <div className="rad rovnake">
            {vidno('kalendar') && <Kalendar key={mesiac} data={data} mesiac={mesiac} farby={farby} />}
            {vidno('majetok') && <Majetok data={data} />}
          </div>
        </div>
      )}
    </>
  );
}

function PasMesiaca({ data, mesiac, setMesiac }) {
  const t = tokPenazi(data, mesiac);
  const max = Math.max(t.prijmySpolu, t.vydavkySpolu);
  const pct = t.prijmySpolu > 0 ? Math.round((t.rozdiel / t.prijmySpolu) * 100) : 0;
  return (
    <Pas popis={`Súhrn: ${MESIACE[mesiac - 1]} ${data.rok}`}>
      <div className="pas-hore">
        <h2>{MESIACE[mesiac - 1]} <span>{data.rok}</span></h2>
        <div className="pas-sipky">
          <button aria-label="Predošlý mesiac" disabled={mesiac <= 1} onClick={() => setMesiac(mesiac - 1)}>‹</button>
          <button aria-label="Ďalší mesiac" disabled={mesiac >= data.tentoMesiac.mesiac} onClick={() => setMesiac(mesiac + 1)}>›</button>
        </div>
      </div>
      <Bilancia nazov="Prišlo" hotove={t.prijmySpolu} max={max} druh="prijem" />
      <Bilancia nazov="Odišlo" hotove={t.vydavkySpolu} max={max} druh="vydavok" />
      {max > 0 && <p>{t.rozdiel >= 0 ? <>Zostalo <b>{kc(t.rozdiel)}</b>, teda <b>{pct} %</b> z príjmov</> : <>Výdavky sú o <b>{kc(-t.rozdiel)}</b> vyššie ako príjmy</>}</p>}
    </Pas>
  );
}

function Tok({ data, mesiac, farby }) {
  const t = tokPenazi(data, mesiac);
  return (
    <Karta titulok="Tok peňazí" className="graf-karta">
      {t.spolu > 0 ? <TokGraf tok={t} farby={farby} /> : <p className="prazdne">V tomto mesiaci zatiaľ nič neprišlo ani neodišlo.</p>}
      {t.zUctov > 0 && <p className="popis">„Z peňazí na účtoch“ je časť, ktorú príjmy tohto mesiaca nepokryli.</p>}
      <p className="popis">Počíta sa len to, čo už naozaj prišlo a odišlo.{!data.presunyRok && ' Investície a sporenie sú zatiaľ započítané v tom, čo zostalo.'}</p>
    </Karta>
  );
}

const stupen = (s) => (s <= 0 ? 0 : s < 500 ? 1 : s < 1500 ? 2 : s < 5000 ? 3 : 4);
const skratene = (n) => (n >= 1000 ? <>{(Math.round(n / 100) / 10).toLocaleString('sk-SK')}<em> tis.</em></> : String(Math.round(n)));

function Kalendar({ data, mesiac, farby }) {
  const k = kalendar(data, mesiac);
  const dnesDen = mesiac === data.tentoMesiac.mesiac ? Number(data.dnes.slice(8, 10)) : null;
  const [vybrany, setVybrany] = useState(() => dnesDen || [...k.dni].reverse().find((d) => d.vydavky.length)?.den || 1);
  const v = k.dni[vybrany - 1];
  return (
    <Karta titulok="Kalendár výdavkov" className="graf-karta" akcia={<span className="graf-suhrn">spolu <b>{kc(k.spolu)}</b>{k.caka > 0 && <> · čaká <b>{kc(k.caka)}</b></>}</span>}>
      <div className="kal">
        {['po', 'ut', 'st', 'št', 'pi', 'so', 'ne'].map((d) => <span key={d} className="kal-den-nazov">{d}</span>)}
        {k.dni.map((d) => {
          const popis = [`${d.den}. ${MESIACE[mesiac - 1]}`, d.zaplatene > 0 && `zaplatené ${kc(d.zaplatene)}`, d.caka > 0 && `čaká ${kc(d.caka)}`, d.prijem > 0 && `príjem ${kc(d.prijem)}`].filter(Boolean).join(', ');
          return (
            <button key={d.den} type="button" className={`kal-den s${stupen(d.zaplatene)}${d.caka > 0 ? ' caka' : ''}${d.den === dnesDen ? ' dnes' : ''}`}
              style={d.den === 1 ? { gridColumnStart: k.posun + 1 } : undefined} aria-pressed={d.den === vybrany} aria-label={popis} title={popis} onClick={() => setVybrany(d.den)}>
              <b>{d.den}</b>
              <span>{d.zaplatene > 0 ? skratene(d.zaplatene) : d.caka > 0 ? skratene(d.caka) : ''}</span>
              {d.prijem > 0 && <i aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <div className="legenda kal-legenda">
        <span><i className="s1" />do 500</span><span><i className="s2" />do 1 500</span><span><i className="s3" />do 5 000</span><span><i className="s4" />viac Kč</span>
        <span><i className="caka" />ešte čaká</span><span><i className="prijem" />prišiel príjem</span>
      </div>
      <div className="kal-detail" aria-live="polite">
        <strong>{v.den}. {MESIACE[mesiac - 1]}</strong>
        {!v.vydavky.length && !v.prijmy.length && <p className="prazdne">V tento deň nie sú žiadne pohyby.</p>}
        {v.vydavky.map((p) => <PohybDna key={`v${p.riadok}`} farba={farby(p.kategoria)} nazov={p.popis} pod={`${p.kategoria}${p.zaplatene ? '' : ' · ešte čaká'}`} suma={`− ${kc(p.suma)}`} />)}
        {v.prijmy.map((p) => <PohybDna key={`p${p.riadok}`} farba="var(--prijem)" nazov={p.popis} pod={`Príjem${p.prijate ? '' : ' · ešte čaká'}`} suma={`+ ${kc(p.suma)}`} />)}
      </div>
      {k.bezDatumu > 0 && <p className="popis">Platby bez dátumu za {kc(k.bezDatumu)} v kalendári nevidno.</p>}
    </Karta>
  );
}

function PohybDna({ farba, nazov, pod, suma }) {
  return <div className="kal-pohyb"><i style={{ background: farba }} /><span><b>{nazov}</b> <small>{pod}</small></span><b>{suma}</b></div>;
}

const TYPY = [['investicie', 'Investície', '#1D4ED8'], ['bezne', 'Bežné účty a hotovosť', '#7BA0F2'], ['sporenie', 'Sporenie', '#C3D3FA']];

function Majetok({ data }) {
  const body = vyvojMajetku(data);
  const s = skladbaMajetku(data.ucty);
  const plus = s.investicie + s.bezne + s.sporenie;
  const pred = body[body.length - 2];
  const jeOdhad = body.some((b) => b.odhad);
  return (
    <Karta titulok="Vývoj majetku" className="graf-karta" akcia={pred && <span className="graf-suhrn">{pred.odhad ? '≈ ' : ''}<b>{kcZnamienko(data.majetokCzk - pred.stav)}</b> od konca minulého mesiaca</span>}>
      <div className="velke-cislo">{kc(data.majetokCzk)}</div>
      {body.length > 1 ? <MajetokHistoriaGraf body={body} /> : <p className="prazdne">Krivka sa začne kresliť, keď bude uložený aspoň jeden starší stav.</p>}
      {jeOdhad && <p className="popis">Čiarkovaná časť je odhad dopočítaný zo zapísaných príjmov a výdavkov. Nezachytí zmenu hodnoty investícií ani pohyby, ktoré v hárku chýbajú.</p>}
      <h3 className="graf-podnadpis">Z čoho sa skladá</h3>
      {plus > 0 && <div className="skladba" aria-hidden="true">{TYPY.filter(([k]) => s[k] > 0).map(([k, , f]) => <div key={k} style={{ flexGrow: s[k], background: f }} />)}</div>}
      <div>
        {TYPY.filter(([k]) => s[k] > 0).map(([k, n, f]) => <div key={k} className="kal-pohyb skladba-riadok"><i style={{ background: f }} /><span>{n}</span><small>{Math.round((s[k] / plus) * 100)} %</small><b>{kc(s[k])}</b></div>)}
        {s.dlh < 0 && <div className="kal-pohyb skladba-riadok"><i style={{ background: 'var(--vydavok)' }} /><span>Kreditky a mínus na účtoch</span><b>− {kc(-s.dlh)}</b></div>}
      </div>
    </Karta>
  );
}
