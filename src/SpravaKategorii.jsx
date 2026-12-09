import { useEffect, useRef, useState } from 'react';
import { upravKategoriu } from './api';
import { IconKos } from './icons';

const TYPY = ['Variabilné', 'Fixné'];

// Dialog: pridanie, premenovanie, zmena typu a zmazanie kategorii (zapisuje do harku Kategorie).
export default function SpravaKategorii({ data, onZmena }) {
  const dlg = useRef(null);
  const [otvorene, setOtvorene] = useState(false);
  const [riadky, setRiadky] = useState([]);
  const [novy, setNovy] = useState({ nazov: '', typ: 'Variabilné' });
  const [stav, setStav] = useState({});
  const [sprava, setSprava] = useState(null);

  const zoznam = data.kategorieInfo?.length
    ? data.kategorieInfo
    : (data.zoznamKategorii || []).map((nazov) => ({ nazov, typ: '' }));

  useEffect(() => { if (otvorene) dlg.current?.showModal(); }, [otvorene]);
  useEffect(() => { setRiadky(zoznam.map((k) => ({ ...k, povodny: k.nazov, povodnyTyp: k.typ }))); }, [data]); // eslint-disable-line

  const zavri = () => { dlg.current?.close(); setOtvorene(false); setSprava(null); };
  const zmenRiadok = (i, k, v) => setRiadky((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function vykonaj(kluc, body) {
    setStav((s) => ({ ...s, [kluc]: 'uklada' }));
    setSprava(null);
    try {
      const r = await upravKategoriu(body);
      setSprava({ ok: true, text: r.text });
      onZmena?.(r.text);
      return true;
    } catch (err) {
      setSprava({ ok: false, text: err.message });
      if (err.name === 'AuthError') { zavri(); onZmena?.(null, err); }
    } finally {
      setStav((s) => ({ ...s, [kluc]: null }));
    }
  }

  const uloz = (k, i) => vykonaj(`u${i}`, { op: 'upravit', kategoria: k.povodny, novy: k.nazov.trim(), typKat: k.typ });
  const zmaz = (k, i) => {
    if (!window.confirm(`Zmazať kategóriu „${k.povodny}“?\n\nPlatby, ktoré ju už majú, si ponechajú pôvodný názov.`)) return;
    vykonaj(`z${i}`, { op: 'zmazat', kategoria: k.povodny });
  };
  const pridaj = (e) => {
    e.preventDefault();
    if (!novy.nazov.trim()) return;
    vykonaj('novy', { op: 'pridat', novy: novy.nazov.trim(), typKat: novy.typ }).then((ok) => ok && setNovy({ nazov: '', typ: 'Variabilné' }));
  };

  return (
    <>
      <button className="sekundarne" onClick={() => setOtvorene(true)}>Upraviť kategórie</button>
      {otvorene && (
        <dialog ref={dlg} className="uprava sprava-kat" onClose={() => { setOtvorene(false); setSprava(null); }}>
          <div className="sprava-kat-obsah">
            <h2>Kategórie</h2>
            <p className="popis">Premenovanie sa prepíše aj pri všetkých starších platbách. Typ určuje, či je výdavok fixný (nájom, predplatné) alebo variabilný.</p>

            <div className="kat-tabulka">
              {riadky.map((k, i) => {
                const zmenene = k.nazov.trim() !== k.povodny || (k.typ && k.typ !== k.povodnyTyp);
                return (
                  <div key={k.povodny} className="kat-riadok">
                    <input value={k.nazov} onChange={(e) => zmenRiadok(i, 'nazov', e.target.value)} aria-label={`Názov kategórie ${k.povodny}`} maxLength={40} />
                    <select value={k.typ || 'Variabilné'} onChange={(e) => zmenRiadok(i, 'typ', e.target.value)} aria-label={`Typ kategórie ${k.povodny}`}>
                      {TYPY.map((t) => <option key={t}>{t}</option>)}
                    </select>
                    {zmenene
                      ? <button className="maly" disabled={!!stav[`u${i}`] || !k.nazov.trim()} onClick={() => uloz(k, i)}>{stav[`u${i}`] ? '…' : 'Uložiť'}</button>
                      : <button className="ikona maly-kos" disabled={!!stav[`z${i}`]} onClick={() => zmaz(k, i)} aria-label={`Zmazať kategóriu ${k.povodny}`} title="Zmazať">{stav[`z${i}`] ? '…' : <IconKos />}</button>}
                  </div>
                );
              })}
            </div>

            <form className="kat-riadok kat-novy" onSubmit={pridaj}>
              <input value={novy.nazov} onChange={(e) => setNovy((n) => ({ ...n, nazov: e.target.value }))} placeholder="Nová kategória, napr. Deti" aria-label="Názov novej kategórie" maxLength={40} />
              <select value={novy.typ} onChange={(e) => setNovy((n) => ({ ...n, typ: e.target.value }))} aria-label="Typ novej kategórie">
                {TYPY.map((t) => <option key={t}>{t}</option>)}
              </select>
              <button className="primarne male" disabled={!novy.nazov.trim() || stav.novy}>{stav.novy ? '…' : 'Pridať'}</button>
            </form>

            {sprava && <p className={`odpoved-mala ${sprava.ok ? '' : 'chyba'}`} role="status">{sprava.text}</p>}
            <div className="uprava-tlacidla"><button type="button" className="sekundarne" onClick={zavri}>Hotovo</button></div>
          </div>
        </dialog>
      )}
    </>
  );
}
