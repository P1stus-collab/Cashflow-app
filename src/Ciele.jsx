import { useEffect, useRef, useState } from 'react';
import { kc, MESIACE_SKR } from './format';
import { Karta } from './Prehlad';
import { upravCiel } from './api';
import { IconPero } from './icons';
import Pas from './Pas';
import Pohar, { TVARY, IKONY, FARBY, HLADINY, vzhladCiela, svetlejsia } from './Pohar';

const cislo = (v) => (String(v ?? '').trim() === '' ? '' : Number(String(v).replace(/\s/g, '').replace(',', '.')));
const pct = (c) => (c.ciel > 0 ? (c.nasetrene / c.ciel) * 100 : 0);

// kedy bude ciel hotovy pri sucasnom mesacnom vklade / kolko treba mesacne do terminu
function vyhlad(c, dnes) {
  const zostava = Math.max(0, c.ciel - c.nasetrene);
  if (zostava <= 0) return 'Hotovo! Cieľ je naplnený.';
  const casti = [];
  if (c.termin) {
    const [y, m] = c.termin.split('-').map(Number);
    const mes = (y - dnes.getFullYear()) * 12 + (m - 1 - dnes.getMonth());
    if (mes > 0) casti.push(`do ${MESIACE_SKR[m - 1]} ${y} treba ${kc(Math.ceil(zostava / mes))}/mes.`);
    else casti.push(`termín ${MESIACE_SKR[m - 1]} ${y} už prešiel`);
  }
  if (c.mesacne > 0) {
    const mes = Math.ceil(zostava / c.mesacne);
    const d = new Date(dnes.getFullYear(), dnes.getMonth() + mes, 1);
    casti.unshift(`${kc(c.mesacne)}/mes. · hotovo ${MESIACE_SKR[d.getMonth()]} ${d.getFullYear()}`);
  }
  return casti.join(' · ') || `chýba ${kc(zostava)}`;
}

export default function Ciele({ data, onZapisane }) {
  const [sprava, setSprava] = useState(null);
  const [upravuje, setUpravuje] = useState(null); // {ciel, i} alebo {novy: true}
  const [vzhlad, setVzhlad] = useState(null);
  const [odklada, setOdklada] = useState(null);
  const dnes = new Date(`${data.dnes}T00:00`);
  const ciele = data.ciele;

  const poZmene = (text, err) => {
    if (err) return onZapisane?.(err);
    if (text) setSprava(text);
    onZapisane?.();
  };

  if (ciele == null) return <div className="obsah uzke"><NastavenieCielov /></div>;

  const spoluC = ciele.reduce((s, c) => s + c.ciel, 0);
  const spoluN = ciele.reduce((s, c) => s + c.nasetrene, 0);
  const sporiaci = (data.ucty || []).find((u) => /spori/i.test(u.nazov));

  return (
    <div className="obsah">
      <Pas popis="Našetrené na ciele">
        <div className="pas-hore">
          <div className="pas-cislo">
            <span>Našetrené na všetky ciele</span>
            <b>{kc(spoluN)} <em>/ {kc(spoluC)}</em></b>
          </div>
          <button className="pas-tlacidlo" onClick={() => setUpravuje({ novy: true })}>Nový cieľ</button>
        </div>
        {spoluN > 0 && (
          <div className="ciele-pruh" aria-hidden="true">
            {ciele.map((c, i) => c.nasetrene > 0 && <i key={c.nazov} style={{ width: `${(c.nasetrene / Math.max(spoluC, spoluN)) * 100}%`, background: vzhladCiela(c, i).farba }} />)}
          </div>
        )}
        {sporiaci && <p>Na účte {sporiaci.nazov} je <b>{kc(sporiaci.suma, sporiaci.mena)}</b></p>}
      </Pas>
      {sprava && <p className="odpoved-mala bez-odsadenia" role="status">{sprava}</p>}

      {ciele.length === 0 ? (
        <Karta><p className="prazdne">Zatiaľ nemáš žiadny cieľ. Pridaj si prvý – napríklad dovolenku, rezervu alebo nové auto.</p></Karta>
      ) : (
        <div className="ciele-mriezka">
          {ciele.map((c, i) => {
            const v = vzhladCiela(c, i);
            return (
              <section key={c.nazov} className="karta ciel-karta" style={{ '--ciel-farba': v.farba, '--ciel-svetla': svetlejsia(v.farba, 0.9) }}>
                <div className="ciel-akcie-hore">
                  <button className="ikona maly-kos" onClick={() => setVzhlad({ c, i })} aria-label={`Vzhľad pohára ${c.nazov}`} title="Vzhľad pohára"><IconStetec /></button>
                  <button className="ikona maly-kos" onClick={() => setUpravuje({ c, i })} aria-label={`Upraviť cieľ ${c.nazov}`} title="Upraviť cieľ"><IconPero /></button>
                </div>
                <button className="pohar-tlacidlo" onClick={() => setVzhlad({ c, i })} aria-label={`Zmeniť vzhľad pohára ${c.nazov}`}>
                  <Pohar pct={pct(c)} vzhlad={v} suma={c.nasetrene} sirka={120} popis={`${c.nazov}: naplnené na ${Math.round(pct(c))} %`} />
                </button>
                <h2>{c.nazov}</h2>
                <div className="ciel-sumy"><b>{kc(c.nasetrene)}</b> / {kc(c.ciel)}<span className="ciel-pct"> · {Math.round(pct(c))} %</span></div>
                <div className="ciel-vyhlad">{vyhlad(c, dnes)}</div>
                <button className="sekundarne ciel-odlozit" onClick={() => setOdklada(c)}>Odložiť peniaze</button>
              </section>
            );
          })}
        </div>
      )}

      {upravuje && <CielDialog ciel={upravuje.c} index={upravuje.i ?? ciele.length} onZavri={() => setUpravuje(null)} onHotovo={poZmene} />}
      {vzhlad && <VzhladDialog ciel={vzhlad.c} index={vzhlad.i} onZavri={() => setVzhlad(null)} onHotovo={poZmene} />}
      {odklada && <OdlozitDialog ciel={odklada} onZavri={() => setOdklada(null)} onHotovo={poZmene} />}
    </div>
  );
}

const IconStetec = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4l6 6-8 8-6-6z M6 12l-3 6 6-3" /></svg>;

function useDialog() {
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return ref;
}

async function vykonaj(body, setStav, onZavri, onHotovo) {
  setStav('uklada');
  try {
    const r = await upravCiel(body);
    onZavri();
    onHotovo?.(r.text);
  } catch (err) {
    setStav(err.message);
    if (err.name === 'AuthError') { onZavri(); onHotovo?.(null, err); }
  }
}

function CielDialog({ ciel, index, onZavri, onHotovo }) {
  const dlg = useDialog();
  const novy = !ciel;
  const [f, setF] = useState(() => ({ nazov: ciel?.nazov || '', ciel: ciel ? String(ciel.ciel) : '', nasetrene: ciel ? String(ciel.nasetrene) : '', mesacne: ciel?.mesacne ? String(ciel.mesacne) : '', termin: ciel?.termin || '' }));
  const [stav, setStav] = useState(null);
  const zmen = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const zavri = () => { dlg.current?.close(); onZavri(); };
  const uloz = (e) => {
    e.preventDefault();
    const telo = { nazov: f.nazov.trim(), ciel: cislo(f.ciel), nasetrene: cislo(f.nasetrene), mesacne: cislo(f.mesacne), termin: f.termin };
    if (!telo.nazov || !(telo.ciel > 0)) return setStav('Zadaj názov a cieľovú sumu.');
    if (novy) telo.vzhlad = vzhladCiela(null, index);
    vykonaj({ op: novy ? 'pridat' : 'upravit', ciel: { ...telo, povodny: ciel?.nazov } }, setStav, zavri, onHotovo);
  };
  const zmaz = () => {
    if (!window.confirm(`Zmazať cieľ „${ciel.nazov}“?\n\nNašetrené peniaze zostanú na účte, zmizne len pohár.`)) return;
    vykonaj({ op: 'zmazat', ciel: { povodny: ciel.nazov } }, setStav, zavri, onHotovo);
  };
  return (
    <dialog ref={dlg} className="uprava" onClose={onZavri}>
      <form onSubmit={uloz}>
        <h2>{novy ? 'Nový cieľ' : 'Upraviť cieľ'}</h2>
        <label className="pole">Názov<input value={f.nazov} onChange={zmen('nazov')} maxLength={60} placeholder="napr. Dovolenka – leto" required /></label>
        <div className="uprava-2">
          <label className="pole">Cieľová suma (Kč)<input inputMode="decimal" value={f.ciel} onChange={zmen('ciel')} required /></label>
          <label className="pole">Už našetrené (Kč)<input inputMode="decimal" value={f.nasetrene} onChange={zmen('nasetrene')} placeholder="0" /></label>
        </div>
        <div className="uprava-2">
          <label className="pole">Mesačne odkladám (Kč)<input inputMode="decimal" value={f.mesacne} onChange={zmen('mesacne')} placeholder="voliteľné" /></label>
          <label className="pole">Chcem to mať do<input type="month" value={f.termin} onChange={zmen('termin')} /></label>
        </div>
        {stav && stav !== 'uklada' && <p className="odpoved-mala chyba bez-odsadenia" role="alert">{stav}</p>}
        <div className="uprava-tlacidla medzi">
          {!novy ? <button type="button" className="link cerveny" onClick={zmaz} disabled={stav === 'uklada'}>Zmazať cieľ</button> : <span />}
          <div className="uprava-tlacidla">
            <button type="button" className="sekundarne" onClick={zavri}>Zrušiť</button>
            <button className="primarne male" disabled={stav === 'uklada'}>{stav === 'uklada' ? 'Ukladám…' : 'Uložiť'}</button>
          </div>
        </div>
      </form>
    </dialog>
  );
}

function OdlozitDialog({ ciel, onZavri, onHotovo }) {
  const dlg = useDialog();
  const [suma, setSuma] = useState(ciel.mesacne ? String(ciel.mesacne) : '');
  const [vybrat, setVybrat] = useState(false);
  const [stav, setStav] = useState(null);
  const zavri = () => { dlg.current?.close(); onZavri(); };
  const uloz = (e) => {
    e.preventDefault();
    const s = cislo(suma);
    if (!(s > 0)) return setStav('Zadaj sumu.');
    vykonaj({ op: 'odlozit', ciel: { povodny: ciel.nazov, vklad: vybrat ? -s : s } }, setStav, zavri, onHotovo);
  };
  const po = Math.max(0, ciel.nasetrene + (vybrat ? -1 : 1) * (Number(cislo(suma)) || 0));
  return (
    <dialog ref={dlg} className="uprava" onClose={onZavri}>
      <form onSubmit={uloz}>
        <h2>{ciel.nazov}</h2>
        <div className="segment" role="group" aria-label="Pridať alebo vybrať">
          <button type="button" aria-pressed={!vybrat} onClick={() => setVybrat(false)}>Odložiť</button>
          <button type="button" aria-pressed={vybrat} onClick={() => setVybrat(true)}>Vybrať</button>
        </div>
        <label className="pole">Suma (Kč)<input inputMode="decimal" value={suma} onChange={(e) => setSuma(e.target.value)} autoFocus /></label>
        <p className="popis">Po zmene: <b>{kc(po)}</b> z {kc(ciel.ciel)} ({ciel.ciel ? Math.round((po / ciel.ciel) * 100) : 0} %). Zapíše sa len do hárku Ciele – presun peňazí medzi účtmi si zapíš zvlášť.</p>
        {stav && stav !== 'uklada' && <p className="odpoved-mala chyba bez-odsadenia" role="alert">{stav}</p>}
        <div className="uprava-tlacidla">
          <button type="button" className="sekundarne" onClick={zavri}>Zrušiť</button>
          <button className="primarne male" disabled={stav === 'uklada'}>{stav === 'uklada' ? 'Ukladám…' : 'Uložiť'}</button>
        </div>
      </form>
    </dialog>
  );
}

function VzhladDialog({ ciel, index, onZavri, onHotovo }) {
  const dlg = useDialog();
  const [v, setV] = useState(() => vzhladCiela(ciel, index));
  const [stav, setStav] = useState(null);
  const zmen = (k, h) => setV((x) => ({ ...x, [k]: h }));
  const zavri = () => { dlg.current?.close(); onZavri(); };
  const uloz = (e) => { e.preventDefault(); vykonaj({ op: 'vzhlad', ciel: { povodny: ciel.nazov, vzhlad: v } }, setStav, zavri, onHotovo); };
  const p = pct(ciel);
  const vlastnaFarba = !FARBY.some((f) => f.farba.toLowerCase() === v.farba.toLowerCase());
  return (
    <dialog ref={dlg} className="uprava vzhlad-dialog" onClose={onZavri}>
      <form onSubmit={uloz}>
        <div className="vzhlad-obsah">
          <div className="vzhlad-nahlad" style={{ background: svetlejsia(v.farba, 0.88) }}>
            <span className="vzhlad-nadpis">Náhľad</span>
            <Pohar pct={p} vzhlad={v} suma={ciel.nasetrene} sirka={170} />
            <b>{ciel.nazov}</b>
            <small>{kc(ciel.nasetrene)} / {kc(ciel.ciel)} · {Math.round(p)} %</small>
          </div>
          <div className="vzhlad-volby">
            <h2>Vzhľad pohára</h2>
            <fieldset><legend>Tvar</legend>
              <div className="tvar-volby">
                {Object.entries(TVARY).map(([k, t]) => (
                  <button key={k} type="button" aria-pressed={v.tvar === k} onClick={() => zmen('tvar', k)}>
                    <Pohar pct={55} vzhlad={{ tvar: k, farba: '#9AA3B2', hladina: 'hladka', ukaz: 'nic' }} sirka={36} popis="" />
                    {t.nazov}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset><legend>Farba tekutiny</legend>
              <div className="farba-volby">
                {FARBY.map((f) => (
                  <button key={f.farba} type="button" className="farba-tekutina" aria-label={f.nazov} aria-pressed={v.farba.toLowerCase() === f.farba.toLowerCase()}
                    style={{ background: `linear-gradient(180deg, ${svetlejsia(f.farba)} 0 35%, ${f.farba} 35% 100%)` }} onClick={() => zmen('farba', f.farba)} />
                ))}
                <label className={`farba-vlastna ${vlastnaFarba ? 'aktivna' : ''}`}><input type="color" value={v.farba} onChange={(e) => zmen('farba', e.target.value)} />Vlastná</label>
              </div>
            </fieldset>
            <fieldset><legend>Ikona</legend>
              <div className="ikona-volby">
                <button type="button" aria-pressed={!v.ikona} onClick={() => zmen('ikona', '')}>Bez</button>
                {Object.entries(IKONY).map(([k, ik]) => (
                  <button key={k} type="button" aria-pressed={v.ikona === k} aria-label={ik.nazov} title={ik.nazov} onClick={() => zmen('ikona', k)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ik.d} /></svg>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="uprava-2">
              <fieldset><legend>Hladina</legend>
                <div className="segment">
                  {HLADINY.map(([k, n]) => <button key={k} type="button" aria-pressed={v.hladina === k} onClick={() => zmen('hladina', k)}>{n}</button>)}
                </div>
              </fieldset>
              <fieldset><legend>V pohári ukázať</legend>
                <div className="segment">
                  {[['percenta', '%'], ['suma', 'Sumu'], ['nic', 'Nič']].map(([k, n]) => <button key={k} type="button" aria-pressed={v.ukaz === k} onClick={() => zmen('ukaz', k)}>{n}</button>)}
                </div>
              </fieldset>
            </div>
            <label className="pole">Štítok na pohári<input value={v.stitok} maxLength={12} placeholder="napr. LETO 2027" onChange={(e) => zmen('stitok', e.target.value)} /></label>
            {stav && stav !== 'uklada' && <p className="odpoved-mala chyba bez-odsadenia" role="alert">{stav}</p>}
            <div className="uprava-tlacidla">
              <button type="button" className="sekundarne" onClick={zavri}>Zrušiť</button>
              <button className="primarne male" disabled={stav === 'uklada'}>{stav === 'uklada' ? 'Ukladám…' : 'Uložiť vzhľad'}</button>
            </div>
          </div>
        </div>
      </form>
    </dialog>
  );
}

function NastavenieCielov() {
  return (
    <Karta titulok="Ciele sporenia – treba ešte nastaviť">
      <p className="popis">Ciele sa ukladajú do tvojho Google hárku, aby boli rovnaké na mobile aj na PC. Na zapnutie treba dve veci:</p>
      <ol className="navod-zoznam">
        <li>V svojom cashflow hárku pridaj záložku <b>Ciele</b> a do prvého riadku napíš stĺpce: <code>Cieľ | Cieľová suma | Našetrené | Mesačne | Termín | Vzhľad</code></li>
        <li>V n8n znova naimportuj workflow <b>Cashflow - Appka + Telegram.json</b> z repozitára (má nové kroky na čítanie a zápis cieľov).</li>
      </ol>
      <p className="popis">Potom stačí appku obnoviť. Ako to vyzerá, si môžeš pozrieť v ukážke: <a href="/?demo#ciele">otvoriť ukážku</a>.</p>
    </Karta>
  );
}
