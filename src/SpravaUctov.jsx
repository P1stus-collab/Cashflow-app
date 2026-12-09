import { useEffect, useRef, useState } from 'react';
import { upravUcet } from './api';
import { kc } from './format';
import { IconKos } from './icons';

export const MENY = ['CZK', 'EUR', 'USD', 'GBP', 'PLN', 'HUF', 'CHF'];
const cislo = (v) => (String(v).trim() === '' ? '' : Number(String(v).replace(/\s/g, '').replace(',', '.')));
const prazdny = { nazov: '', mena: 'EUR', pociatocny: '' };

// Dialog: pridanie, premenovanie, zmena meny / počiatočného stavu a zmazanie účtov (hárok Účty).
export default function SpravaUctov({ data, onZmena, tlacidlo = 'Upraviť' }) {
  const dlg = useRef(null);
  const [otvorene, setOtvorene] = useState(false);
  const [riadky, setRiadky] = useState([]);
  const [novy, setNovy] = useState(prazdny);
  const [stav, setStav] = useState({});
  const [sprava, setSprava] = useState(null);

  const nacitaj = () => setRiadky((data.ucty || []).map((u) => ({
    nazov: u.nazov, mena: u.mena || 'CZK', pociatocny: String(u.pociatocny ?? 0), suma: u.suma, sumaCzk: u.sumaCzk,
    povodny: u.nazov, povodnaMena: u.mena || 'CZK', povodnyStav: String(u.pociatocny ?? 0),
  })));
  useEffect(() => { if (otvorene) dlg.current?.showModal(); }, [otvorene]);
  useEffect(nacitaj, [data]); // eslint-disable-line

  const zavri = () => { dlg.current?.close(); setOtvorene(false); setSprava(null); };
  const zmenRiadok = (i, k, v) => setRiadky((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  async function vykonaj(kluc, op, ucet) {
    setStav((s) => ({ ...s, [kluc]: 'uklada' }));
    setSprava(null);
    try {
      const r = await upravUcet(op, ucet);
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

  const zleCislo = (v) => String(v).trim() !== '' && !Number.isFinite(cislo(v));
  const uloz = (u, i) => {
    if (u.mena !== u.povodnaMena && !window.confirm(`Zmeniť menu účtu „${u.povodny}“ z ${u.povodnaMena} na ${u.mena}?\n\nStav účtu sa bude počítať v ${u.mena}; platby v inej mene sa prepočítajú aktuálnym kurzom.`)) return;
    vykonaj(`u${i}`, 'upravit', { povodny: u.povodny, nazov: u.nazov.trim(), mena: u.mena, pociatocny: cislo(u.pociatocny) });
  };
  const zmaz = (u, i) => {
    const zostatok = Math.abs(Number(u.suma) || 0) >= 0.5 ? `\n\nNa účte je teraz ${kc(u.suma, u.mena)} – tento zostatok sa prestane rátať do majetku.` : '';
    if (!window.confirm(`Zmazať účet „${u.povodny}“?\n\nStaršie platby si ponechajú jeho názov, len sa už nebudú rátať do žiadneho účtu.${zostatok}`)) return;
    vykonaj(`z${i}`, 'zmazat', { povodny: u.povodny });
  };
  const pridaj = (e) => {
    e.preventDefault();
    if (!novy.nazov.trim() || zleCislo(novy.pociatocny)) return;
    vykonaj('novy', 'pridat', { nazov: novy.nazov.trim(), mena: novy.mena, pociatocny: cislo(novy.pociatocny) }).then((ok) => ok && setNovy(prazdny));
  };
  const moznosti = (m) => [...new Set([...MENY, m])];

  return (
    <>
      <button className="link" onClick={() => { nacitaj(); setOtvorene(true); }}>{tlacidlo}</button>
      {otvorene && (
        <dialog ref={dlg} className="uprava sprava-kat sprava-uctov" onClose={() => { setOtvorene(false); setSprava(null); }}>
          <div className="sprava-kat-obsah">
            <h2>Účty</h2>
            <p className="popis">Každý účet môže mať vlastnú menu. <b>Počiatočný stav</b> je suma na účte pred prvým zápisom v appke, ďalej sa stav ráta sám z platieb, príjmov a presunov. Premenovanie sa prepíše aj pri starších platbách.</p>

            <div className="ucet-hlavicka" aria-hidden="true"><span>Názov</span><span>Mena</span><span>Počiatočný stav</span><span /></div>
            <div className="kat-tabulka">
              {riadky.map((u, i) => {
                const zmenene = u.nazov.trim() !== u.povodny || u.mena !== u.povodnaMena || String(cislo(u.pociatocny)) !== String(cislo(u.povodnyStav));
                return (
                  <div key={u.povodny} className="ucet-riadok">
                    <input className="ucet-nazov" value={u.nazov} onChange={(e) => zmenRiadok(i, 'nazov', e.target.value)} aria-label={`Názov účtu ${u.povodny}`} maxLength={40} />
                    <select value={u.mena} onChange={(e) => zmenRiadok(i, 'mena', e.target.value)} aria-label={`Mena účtu ${u.povodny}`}>
                      {moznosti(u.mena).map((m) => <option key={m}>{m}</option>)}
                    </select>
                    <input inputMode="decimal" value={u.pociatocny} onChange={(e) => zmenRiadok(i, 'pociatocny', e.target.value)} aria-label={`Počiatočný stav účtu ${u.povodny}`} aria-invalid={zleCislo(u.pociatocny)} />
                    {zmenene
                      ? <button className="maly" disabled={!!stav[`u${i}`] || !u.nazov.trim() || zleCislo(u.pociatocny)} onClick={() => uloz(u, i)}>{stav[`u${i}`] ? '…' : 'Uložiť'}</button>
                      : <button className="ikona maly-kos" disabled={!!stav[`z${i}`] || riadky.length <= 1} onClick={() => zmaz(u, i)} aria-label={`Zmazať účet ${u.povodny}`} title="Zmazať">{stav[`z${i}`] ? '…' : <IconKos />}</button>}
                    <small className="ucet-stav">Teraz {kc(u.suma, u.mena)}{u.mena !== 'CZK' && u.sumaCzk != null ? ` ≈ ${kc(u.sumaCzk)}` : ''}</small>
                  </div>
                );
              })}
            </div>

            <form className="ucet-riadok kat-novy" onSubmit={pridaj}>
              <input className="ucet-nazov" value={novy.nazov} onChange={(e) => setNovy((n) => ({ ...n, nazov: e.target.value }))} placeholder="Nový účet, napr. Revolut EUR" aria-label="Názov nového účtu" maxLength={40} />
              <select value={novy.mena} onChange={(e) => setNovy((n) => ({ ...n, mena: e.target.value }))} aria-label="Mena nového účtu">
                {MENY.map((m) => <option key={m}>{m}</option>)}
              </select>
              <input inputMode="decimal" value={novy.pociatocny} onChange={(e) => setNovy((n) => ({ ...n, pociatocny: e.target.value }))} placeholder="0" aria-label="Počiatočný stav nového účtu" aria-invalid={zleCislo(novy.pociatocny)} />
              <button className="primarne male" disabled={!novy.nazov.trim() || zleCislo(novy.pociatocny) || stav.novy}>{stav.novy ? '…' : 'Pridať'}</button>
            </form>

            {sprava && <p className={`odpoved-mala ${sprava.ok ? '' : 'chyba'}`} role="status">{sprava.text}</p>}
            <div className="uprava-tlacidla"><button type="button" className="sekundarne" onClick={zavri}>Hotovo</button></div>
          </div>
        </dialog>
      )}
    </>
  );
}
