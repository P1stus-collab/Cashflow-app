import { useEffect, useRef, useState } from 'react';
import { upravZaznam } from './api';
import { IconPero } from './icons';
import { jeCudziaMena, znakMeny } from './format';

const PREDVOLENE_KATEGORIE = ['Jedlo', 'Tankovanie', 'Bývanie', 'Doprava', 'Splátky', 'Predplatné', 'Zábava', 'Ostatné'];

// Tlacidlo + dialog na upravu zaznamu (vydavok alebo prijem) priamo v harku.
export default function UpravitTlacidlo({ p, data, onUpravene }) {
  const dlg = useRef(null);
  const [form, setForm] = useState(null);
  const [stav, setStav] = useState(null);
  const prijem = p.typ === 'prijem';
  const riadky = p.riadky?.length ? p.riadky : [p.riadok].filter(Boolean);
  const viac = riadky.length > 1;
  const kategorie = data?.zoznamKategorii?.length ? data.zoznamKategorii : (Object.keys(data?.rozpocty || {}).length ? Object.keys(data.rozpocty) : PREDVOLENE_KATEGORIE);
  const ucty = (data?.ucty || []).map((u) => u.nazov);
  const meny = Object.fromEntries((data?.ucty || []).map((u) => [u.nazov, u.mena]));

  useEffect(() => { if (form) dlg.current?.showModal(); }, [form]);
  if (!riadky.length) return null;

  const otvor = () => {
    setStav(null);
    setForm({ popis: p.popis || '', suma: String(jeCudziaMena(p) ? p.sumaPovodna : p.suma ?? ''), datum: p.datum || '',
      kategoria: p.kategoria || '', ucet: p.ucet || '', hotovo: prijem ? !!(p.prijate ?? p.zaplatene) : !!p.zaplatene });
  };
  const zavri = () => { dlg.current?.close(); setForm(null); };
  const zmen = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  async function uloz(e) {
    e.preventDefault();
    const povodne = { popis: p.popis || '', suma: String(jeCudziaMena(p) ? p.sumaPovodna : p.suma ?? ''), datum: p.datum || '', kategoria: p.kategoria || '', ucet: p.ucet || '', hotovo: prijem ? !!(p.prijate ?? p.zaplatene) : !!p.zaplatene };
    const zmeny = {};
    for (const k of Object.keys(form)) if (form[k] !== povodne[k]) zmeny[k] = form[k];
    if (viac) delete zmeny.suma;
    if (!Object.keys(zmeny).length) return zavri();
    setStav('uklada');
    try {
      const r = await upravZaznam(prijem ? 'prijmy' : 'vydavky', riadky, p.popis, zmeny, prijem ? null : p.kategoria);
      zavri();
      onUpravene?.(r.text);
    } catch (err) {
      setStav(err.message);
      if (err.name === 'AuthError') { zavri(); onUpravene?.(null, err); }
    }
  }

  return (
    <>
      <button className="ikona maly-kos" onClick={otvor} aria-label={`Upraviť ${p.popis}`} title="Upraviť"><IconPero /></button>
      {form && (
        <dialog ref={dlg} className="uprava" onClose={() => setForm(null)}>
          <form onSubmit={uloz}>
            <h2>Upraviť {prijem ? 'príjem' : 'výdavok'}</h2>
            <label className="pole">Popis<input value={form.popis} onChange={zmen('popis')} /></label>
            <div className="uprava-2">
              <label className="pole">Suma ({znakMeny(p.mena || 'CZK')})
                <input inputMode="decimal" value={form.suma} onChange={zmen('suma')} disabled={viac} />
              </label>
              <label className="pole">Dátum<input type="date" value={form.datum} onChange={zmen('datum')} /></label>
            </div>
            {viac && <p className="popis">Bloček má {riadky.length} položiek – sumu jednotlivých položiek uprav priamo v tabuľke.</p>}
            {!prijem && (
              <label className="pole">Kategória
                <select value={form.kategoria} onChange={zmen('kategoria')}>
                  {[...new Set([form.kategoria, ...kategorie])].filter(Boolean).map((k) => <option key={k}>{k}</option>)}
                </select>
              </label>
            )}
            {ucty.length > 0 && (
              <label className="pole">Účet
                <select value={form.ucet} onChange={zmen('ucet')}>
                  {[...new Set([form.ucet, ...ucty])].map((u) => <option key={u} value={u}>{u || '–'}{meny[u] && meny[u] !== 'CZK' ? ` (${meny[u]})` : ''}</option>)}
                </select>
              </label>
            )}
            <label className="prepinac"><input type="checkbox" checked={form.hotovo} onChange={zmen('hotovo')} /> {prijem ? 'Prijaté' : 'Zaplatené'}</label>
            {stav && stav !== 'uklada' && <p className="odpoved-mala chyba">{stav}</p>}
            <div className="uprava-tlacidla">
              <button type="button" className="sekundarne" onClick={zavri}>Zrušiť</button>
              <button className="primarne male" disabled={stav === 'uklada'}>{stav === 'uklada' ? 'Ukladám…' : 'Uložiť'}</button>
            </div>
          </form>
        </dialog>
      )}
    </>
  );
}
