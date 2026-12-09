import { useState } from 'react';
import { kc, MESIACE } from './format';
import { posliText } from './api';
import { Karta, PlatbaRiadok } from './Prehlad';
import { IconCheck } from './icons';

export default function Platby({ data, onZapisane }) {
  const [stav, setStav] = useState({});
  const cur = data.tentoMesiac.mesiac;
  const vydavky = data.tentoMesiac.cakajuce.filter((p) => p.typ === 'vydavok');
  const prijmy = data.tentoMesiac.cakajuce.filter((p) => p.typ === 'prijem');
  const spolu = vydavky.reduce((s, p) => s + p.suma, 0);

  async function zaplatene(p, i) {
    setStav((s) => ({ ...s, [i]: { posiela: true } }));
    const mm = String(cur).padStart(2, '0');
    const prikaz = p.typ === 'prijem'
      ? `dostal som príjem ${p.popis} (mesiac ${mm})`
      : `zaplatil som ${p.popis} (kategória ${p.kategoria}${p.dlh ? `, dlh ${p.dlh}` : ''}, mesiac ${mm})`;
    try {
      const r = await posliText(prikaz);
      setStav((s) => ({ ...s, [i]: { text: r.text, ok: r.ok } }));
      onZapisane?.();
    } catch (err) {
      setStav((s) => ({ ...s, [i]: { text: err.message, ok: false } }));
      if (err.name === 'AuthError') onZapisane?.(err);
    }
  }

  return (
    <div className="obsah uzke">
      <div className="suhrn-tmavy">
        <span>Ešte odíde – {MESIACE[cur - 1]}</span>
        <b>{kc(spolu)}</b>
        <small>{vydavky.length} {vydavky.length === 1 ? 'platba čaká' : vydavky.length >= 2 && vydavky.length <= 4 ? 'platby čakajú' : 'platieb čaká'} na zaplatenie</small>
      </div>

      <Karta titulok="Čaká na zaplatenie">
        {vydavky.length === 0 && <p className="prazdne">Všetko zaplatené 🎉</p>}
        {vydavky.map((p, i) => (
          <div key={i}>
            <PlatbaRiadok p={p} akcia={
              stav[i]?.ok ? <span className="hotovo"><IconCheck /></span> :
                <button className="maly" disabled={stav[i]?.posiela} onClick={() => zaplatene(p, i)}>{stav[i]?.posiela ? '…' : 'Zaplatené'}</button>
            } />
            {stav[i]?.text && <p className={`odpoved-mala ${stav[i].ok ? '' : 'chyba'}`}>{stav[i].text}</p>}
          </div>
        ))}
      </Karta>

      <Karta titulok="Očakávané príjmy">
        {prijmy.length === 0 && <p className="prazdne">Tento mesiac už žiadny príjem nečakáš.</p>}
        {prijmy.map((p, j) => {
          const i = `p${j}`;
          return (
            <div key={i}>
              <PlatbaRiadok p={p} akcia={
                stav[i]?.ok ? <span className="hotovo"><IconCheck /></span> :
                  <button className="maly" disabled={stav[i]?.posiela} onClick={() => zaplatene(p, i)}>{stav[i]?.posiela ? '…' : 'Prijaté'}</button>
              } />
              {stav[i]?.text && <p className={`odpoved-mala ${stav[i].ok ? '' : 'chyba'}`}>{stav[i].text}</p>}
            </div>
          );
        })}
      </Karta>
      <p className="popis">Tlačidlo „Zaplatené“ pošle do n8n rovnaký príkaz, ako keď napíšeš botovi „zaplatil som …“. V hárku sa riadok označí Zaplatené? = TRUE. „Prijaté“ pri príjme označí Prijaté? = TRUE. Novú pravidelnú platbu naplánuješ v Pridať → Napísať.</p>
    </div>
  );
}
