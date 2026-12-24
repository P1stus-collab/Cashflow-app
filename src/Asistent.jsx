import { Fragment, useEffect, useRef, useState } from 'react';
import { posliChat } from './api';
import { IconSend } from './icons';

const OTAZKY = [
  'Ako na tom som tento mesiac?',
  'Koľko som minul na jedlo?',
  'Zmestím sa do rozpočtu?',
  'Čo ma ešte čaká do konca mesiaca?',
  'Kde by som mohol ušetriť?',
  'Koľko mám odkladať, aby som stihol svoje ciele?',
];

const KLUC = 'cashflow-asistent';
const noveId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function nacitajRozhovor() {
  try {
    const r = JSON.parse(sessionStorage.getItem(KLUC));
    if (r && r.id && Array.isArray(r.spravy)) return r;
  } catch {}
  return { id: noveId(), spravy: [] };
}

// Jednoduchý Markdown z odpovede AI: **tučné** a odrážky „- “ (bez HTML, nič sa nevkladá ako kód)
function Text({ text }) {
  const riadky = String(text || '').split('\n');
  const tucne = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((c, i) => (c.startsWith('**') && c.endsWith('**') && c.length > 4 ? <b key={i}>{c.slice(2, -2)}</b> : <Fragment key={i}>{c}</Fragment>));
  const bloky = [];
  let zoznam = null;
  riadky.forEach((r, i) => {
    const m = r.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);
    if (m) {
      if (!zoznam) { zoznam = []; bloky.push({ zoznam }); }
      zoznam.push(m[1]);
    } else {
      zoznam = null;
      if (r.trim()) bloky.push({ r, i });
    }
  });
  return bloky.map((b, i) => (b.zoznam
    ? <ul key={i}>{b.zoznam.map((x, j) => <li key={j}>{tucne(x)}</li>)}</ul>
    : <p key={i}>{tucne(b.r)}</p>));
}

export default function Asistent({ onAuthError, onZapisane }) {
  const [rozhovor, setRozhovor] = useState(nacitajRozhovor);
  const [text, setText] = useState('');
  const [posiela, setPosiela] = useState(false);
  const koniec = useRef(null);

  useEffect(() => {
    sessionStorage.setItem(KLUC, JSON.stringify(rozhovor));
    koniec.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [rozhovor]);

  async function posli(otazka) {
    const q = otazka.trim();
    if (!q || posiela) return;
    setText('');
    setPosiela(true);
    setRozhovor((r) => ({ ...r, spravy: [...r.spravy, { ja: true, text: q }] }));
    try {
      const r = await posliChat(q, rozhovor.id);
      setRozhovor((x) => ({ ...x, spravy: [...x.spravy, { text: r.text, chyba: !r.ok }] }));
      if (r.ok && /^\s*✅/.test(r.text || '')) onZapisane?.();
    } catch (err) {
      setRozhovor((x) => ({ ...x, spravy: [...x.spravy, { text: err.message, chyba: true }] }));
      if (err.name === 'AuthError') onAuthError?.(err);
    } finally {
      setPosiela(false);
    }
  }

  const prazdny = rozhovor.spravy.length === 0;

  return (
    <div className="obsah uzke asistent">
      <div className="karta chat-karta">
        <div className="karta-hlavicka">
          <h2>Asistent</h2>
          {!prazdny && <button className="link" onClick={() => setRozhovor({ id: noveId(), spravy: [] })} disabled={posiela}>Nový rozhovor</button>}
        </div>
        {prazdny && (
          <div className="chat-uvod">
            <p>Opýtaj sa ma na svoje financie. Odpovedám z tvojej tabuľky – príjmy, výdavky, účty, rozpočty, ciele aj to, čo ťa čaká. Viem aj zapisovať – napíš napr. <i>„káva 80, obed 250, benzín 1200“</i> a každú položku zapíšem zvlášť. Rozumiem aj <i>„včera obed 200 z cashu a previedol som 500 zo sporiaceho“</i>. Ak nenapíšeš, z ktorého účtu si platil, opýtam sa.</p>
            <div className="priklady">
              {OTAZKY.map((o) => <button key={o} className="chip" onClick={() => posli(o)}>{o}</button>)}
            </div>
          </div>
        )}
        <div className="chat-spravy" aria-live="polite">
          {rozhovor.spravy.map((s, i) => (s.ja
            ? <div key={i} className="chat-ja">{s.text}</div>
            : <div key={i} className={`chat-ai ${s.chyba ? 'chyba' : ''}`}><Text text={s.text} /></div>))}
          {posiela && <div className="chat-ai pise" aria-label="Asistent píše"><span /><span /><span /></div>}
          <div ref={koniec} />
        </div>
        <form className="chat-vstup" onSubmit={(e) => { e.preventDefault(); posli(text); }}>
          <textarea rows={1} value={text} placeholder="Napíš otázku alebo výdavky…" aria-label="Otázka pre asistenta"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); posli(text); } }} />
          <button className="primarne" type="submit" disabled={!text.trim() || posiela} aria-label="Odoslať"><IconSend /></button>
        </form>
      </div>
      <p className="popis">Asistent používa AI a môže sa pomýliť – dôležité čísla si over v tabuľke. Nie je to finančné poradenstvo.</p>
    </div>
  );
}
