import { useRef, useState } from 'react';
import { posliBlocek, posliText, zmensiFotku } from './api';
import { IconFoto, IconSend } from './icons';
import { Karta } from './Prehlad';

const PRIKLADY = [
  'zaplatil som nájom',
  'dostal som 1000 od Fledy',
  'previedol som 2000 z osobného na sporiaci účet',
  'kino 350 Kč z cashu',
  'obed v Rakúsku 24 €',
  'Netflix 329 Kč každý mesiac k 5., naplánuj do konca roka',
  'čo ma tento mesiac ešte čaká?',
  'koľko som minul na jedlo?',
];

export default function Pridat({ data, onZapisane }) {
  const [rezim, setRezim] = useState('blocek');
  const [foto, setFoto] = useState(null);
  const [ucet, setUcet] = useState('Osobný účet');
  const [text, setText] = useState('');
  const [posiela, setPosiela] = useState(false);
  const [log, setLog] = useState([]);
  const fileRef = useRef(null);
  const ucty = (data?.ucty || []).filter((u) => !/invest/i.test(u.nazov)).map((u) => u.nazov);
  const meny = Object.fromEntries((data?.ucty || []).map((u) => [u.nazov, u.mena]));

  async function vyberFoto(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      setFoto(await zmensiFotku(f));
    } catch (err) {
      setLog((l) => [{ ja: 'Fotka', odpoved: err.message, chyba: true }, ...l]);
    }
  }

  async function odoslat(co) {
    setPosiela(true);
    const zaznam = co.foto ? { ja: `📷 Bloček (${co.ucet})`, nahlad: co.foto } : { ja: co.text };
    try {
      const r = co.foto ? await posliBlocek(co.foto, co.ucet) : await posliText(co.text);
      setLog((l) => [{ ...zaznam, odpoved: r.text, chyba: !r.ok }, ...l]);
      if (co.foto) setFoto(null); else setText('');
      onZapisane?.();
    } catch (err) {
      setLog((l) => [{ ...zaznam, odpoved: err.message, chyba: true }, ...l]);
      if (err.name === 'AuthError') onZapisane?.(err);
    } finally {
      setPosiela(false);
    }
  }

  return (
    <div className="obsah uzke">
      <div className="segment" role="tablist" aria-label="Typ záznamu">
        <button role="tab" aria-selected={rezim === 'blocek'} onClick={() => setRezim('blocek')}>Bloček</button>
        <button role="tab" aria-selected={rezim === 'text'} onClick={() => setRezim('text')}>Napísať</button>
      </div>

      {rezim === 'blocek' && (
        <Karta>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={vyberFoto} hidden />
          {!foto ? (
            <button className="foto-tlacidlo" onClick={() => fileRef.current.click()}>
              <IconFoto />
              <b>Odfotiť bloček</b>
              <span>alebo vybrať fotku z galérie</span>
            </button>
          ) : (
            <div className="foto-nahlad">
              <img src={foto} alt="Náhľad bločku" />
              <button className="sekundarne" onClick={() => fileRef.current.click()}>Iná fotka</button>
            </div>
          )}
          <label className="pole">
            Zaplatené z účtu
            <select value={ucet} onChange={(e) => setUcet(e.target.value)}>
              {(ucty.length ? ucty : ['Osobný účet', 'Cash']).map((u) => <option key={u} value={u}>{u}{meny[u] && meny[u] !== 'CZK' ? ` (${meny[u]})` : ''}</option>)}
            </select>
          </label>
          <button className="primarne" disabled={!foto || posiela} onClick={() => odoslat({ foto, ucet })}>
            {posiela ? 'AI číta bloček…' : 'Uložiť bloček'}
          </button>
        </Karta>
      )}

      {rezim === 'text' && (
        <Karta>
          <label className="pole">
            Napíš, čo sa stalo – rovnako ako botovi
            <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="napr. zaplatil som nájom, alebo káva 80, obed 250 z cashu"
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && text.trim()) { e.preventDefault(); odoslat({ text: text.trim() }); } }} />
          </label>
          <div className="priklady">
            {PRIKLADY.map((p) => <button key={p} className="chip" onClick={() => setText(p)}>{p}</button>)}
          </div>
          <button className="primarne" disabled={!text.trim() || posiela} onClick={() => odoslat({ text: text.trim() })}>
            {posiela ? 'Spracúvam…' : <>Odoslať <IconSend /></>}
          </button>
        </Karta>
      )}

      {log.length > 0 && (
        <Karta titulok="Odpovede">
          {log.map((z, i) => (
            <div key={i} className="konverzacia">
              <div className="ja">{z.nahlad && <img src={z.nahlad} alt="" />}{z.ja}</div>
              <div className={`odpoved ${z.chyba ? 'chyba' : ''}`}>{z.odpoved}</div>
            </div>
          ))}
        </Karta>
      )}
    </div>
  );
}
