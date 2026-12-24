import { useEffect, useRef, useState } from 'react';
import { kc, kcZnamienko, dniDo, kedy, datumKratko, MESIACE, povodnaSuma, znakMeny, jeCudziaMena } from './format';
import { naplanujPlatby, upravSeriu, upravZaznam, zmazZaznam } from './api';
import { OPAKOVANIE, opakovanie, terminy, termin, serie, planovane, kalendarPlatieb, navrhy } from './opakovane';
import { Karta } from './Prehlad';
import { IconKos, IconPero } from './icons';
import UpravitTlacidlo from './Uprava';
import ZmazatTlacidlo from './Zmazat';
import Znak from './Znak';
import { farbyKategorii } from './Kategorie';

const KLUC_SKRYTE = 'cashflow-navrhy-skryte';
const nacitajSkryte = () => { try { return JSON.parse(localStorage.getItem(KLUC_SKRYTE)) || []; } catch { return []; } };
const harok = (p) => (p.typ === 'prijem' ? 'prijmy' : 'vydavky');
const riadkyZ = (polozky) => polozky.flatMap((p) => p.riadky || [p.riadok]);
const sklonuj = (n, a, b, c) => `${n} ${n === 1 ? a : n >= 2 && n <= 4 ? b : c}`;
const celyDatum = (s) => `${datumKratko(s)} ${s.slice(0, 4)}`;

export default function Kalendar({ data, onZapisane }) {
  const [dRok, dMes, dDen] = data.dnes.split('-').map(Number);
  const [mesiac, setMesiacIdx] = useState(0); // posun od aktualneho mesiaca
  const [vybrany, setVybrany] = useState(dDen);
  const [formular, setFormular] = useState(null);
  const [sprava, setSprava] = useState(null);
  const [skryte, setSkryte] = useState(nacitajSkryte);

  const abs = dRok * 12 + dMes - 1 + mesiac;
  const rok = Math.floor(abs / 12), mes = (abs % 12) + 1;
  const s = serie(data);
  const k = kalendarPlatieb(data, rok, mes, s);
  const tipy = data.planovane ? navrhy(data, s, skryte) : [];
  // v inom mesiaci sa otvori prvy den, kedy sa nieco deje
  const den = k.dni[(vybrany || k.dni.find((d) => d.polozky.length)?.den || 1) - 1];
  const buduce = planovane(data).sort((a, b) => a.datum.localeCompare(b.datum));
  const najblizsie = buduce.filter((p) => p.datum >= data.dnes).slice(0, 6);
  const farby = farbyKategorii(data);
  const mesacne = (typ) => s.filter((x) => x.typ === typ).reduce((n, x) => n + x.naMesiac, 0);

  const max = Math.max(k.prislo + k.pride, k.odislo + k.odide);
  const rozdiel = k.prislo + k.pride - k.odislo - k.odide;

  const zmenMesiac = (o) => { setMesiacIdx(mesiac + o); setVybrany(mesiac + o === 0 ? dDen : null); };
  const po = (text, err) => {
    if (err?.name === 'AuthError') return onZapisane?.(err);
    if (err) return setSprava({ text: err.message, chyba: true });
    setSprava({ text });
    onZapisane?.();
  };
  const skry = (id) => {
    const n = [...skryte, id].slice(-100);
    setSkryte(n);
    try { localStorage.setItem(KLUC_SKRYTE, JSON.stringify(n)); } catch { /* sukromny rezim */ }
  };
  const nova = (x = {}) => setFormular({ typ: 'vydavok', popis: '', suma: '', mena: 'CZK', opakovanie: 'mesacne', kategoria: '', ucet: '', prvy: '', ...x });

  return (
    <>
      <section className="kp-pas" aria-label={`Súhrn: ${MESIACE[mes - 1]} ${rok}`}>
        <div className="kp-pas-hore">
          <h2>{MESIACE[mes - 1]} <span>{rok}</span></h2>
          <div className="kp-sipky">
            <button aria-label="Predošlý mesiac" disabled={mesiac <= 1 - dMes} onClick={() => zmenMesiac(-1)}>‹</button>
            {mesiac !== 0 && <button className="kp-dnes-tl" onClick={() => zmenMesiac(-mesiac)}>Dnes</button>}
            <button aria-label="Ďalší mesiac" disabled={mesiac >= 12} onClick={() => zmenMesiac(1)}>›</button>
          </div>
          <button className="kp-pridat" onClick={() => nova({ prvy: den.datum >= data.dnes ? den.datum : '' })} disabled={!data.planovane}>Naplánovať platbu</button>
        </div>
        <Bilancia nazov="Príde" hotove={k.prislo} caka={k.pride} max={max} druh="prijem" slovo="prišlo" />
        <Bilancia nazov="Odíde" hotove={k.odislo} caka={k.odide} max={max} druh="vydavok" slovo="zaplatené" />
        {max > 0 && <p>{rozdiel >= 0 ? 'Po týchto platbách z príjmov zostane' : 'Platby sú oproti príjmom vyššie o'} <b>{kc(Math.abs(rozdiel))}</b></p>}
      </section>
      {!data.planovane && <p className="popis">Dáta sú zo staršej verzie. Obnov appku, aby sa dali plánovať platby.</p>}
      {sprava && <p className={`kp-sprava ${sprava.chyba ? 'chyba' : ''}`} role="status">{sprava.text}</p>}

      <div className="kp-rozlozenie">
        <Karta className="kp-kalendar">
          <div className="kp-mriezka">
            {['po', 'ut', 'st', 'št', 'pi', 'so', 'ne'].map((d) => <span key={d} className="kal-den-nazov">{d}</span>)}
            {k.dni.map((d) => {
              const popis = [`${d.den}. ${MESIACE[mes - 1]}`, ...d.polozky.map((p) => `${p.popis} ${p.typ === 'prijem' ? 'príjem' : 'platba'} ${kc(p.suma)}${p.hotovo ? (p.typ === 'prijem' ? ', prijaté' : ', zaplatené') : p.meska ? ', po termíne' : ''}`)].join('; ');
              const pohyb = d.polozky.reduce((n, p) => n + (p.typ === 'prijem' ? p.suma : -p.suma), 0);
              const vsetkoHotovo = d.polozky.every((p) => p.hotovo);
              return (
                <button key={d.den} type="button" className={`kp-den${d.polozky.length ? ' plny' : ''}${d.datum === data.dnes ? ' dnes' : d.datum < data.dnes ? ' minuly' : ''}`} style={d.den === 1 ? { gridColumnStart: k.posun + 1 } : undefined}
                  aria-pressed={d.den === den.den} aria-label={popis} onClick={() => setVybrany(d.den)}>
                  <b>{d.den}</b>
                  {d.polozky.length > 0 && (
                    <>
                      <span className="kp-znaky">
                        {d.polozky.slice(0, d.polozky.length > 3 ? 2 : 3).map((p, i) => <Znak key={i} p={p} farby={farby} velkost={30} />)}
                        {d.polozky.length > 3 && <span className="kp-viac">+{d.polozky.length - 2}</span>}
                      </span>
                      <span className={`kp-den-suma${vsetkoHotovo ? '' : pohyb > 0 ? ' kp-plus' : ' caka'}`}>{kcZnamienko(pohyb).replace(' Kč', '')}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </Karta>

        <div className="kp-bok">
          <Karta titulok={`${den.den}. ${MESIACE[mes - 1]}`} className="kp-detail">
            <div aria-live="polite">
              {!den.polozky.length && <p className="prazdne">V tento deň nič nečaká.</p>}
              {den.polozky.map((p) => <Polozka key={`${p.typ}${p.riadok}`} p={p} data={data} farby={farby} po={po} />)}
            </div>
          </Karta>
          <Karta titulok="Najbližšie">
            {najblizsie.length === 0 && <p className="prazdne">Zatiaľ nemáš nič naplánované.</p>}
            <div>
              {najblizsie.map((p) => (
                <div key={`${p.typ}${p.riadok}`} className="kp-riadok">
                  <Znak p={p} farby={farby} />
                  <span><b>{p.popis}</b><small>{datumKratko(p.datum)}, {kedy(p.datum)}</small></span>
                  <b className={p.typ === 'prijem' ? 'kp-plus' : ''}>{p.typ === 'prijem' ? '+' : '−'} {kc(p.suma)}</b>
                </div>
              ))}
            </div>
          </Karta>
        </div>
      </div>

      {tipy.length > 0 && (
        <Karta titulok="Vyzerá to pravidelne">
          <p className="popis">Tieto platby prebehli nedávno a v kalendári ešte nie sú. Pridaj tie, ktoré sa opakujú.</p>
          <div className="kp-tipy">
            {tipy.map((t) => (
              <div key={t.id} className="kp-riadok">
                <Znak p={t} farby={farby} />
                <span><b>{t.popis}</b><small>{kc(t.suma)}{povodnaSuma(t)}, <span className="kp-datum">naposledy {datumKratko(t.datum)}</span></small></span>
                <button className="maly" onClick={() => nova({ typ: t.typ, popis: t.popis, suma: String(jeCudziaMena(t) ? t.sumaPovodna : t.suma), mena: t.mena || 'CZK', kategoria: t.kategoria || '', ucet: t.ucet || '', prvy: t.dalsi })}>Pridať</button>
                <button className="ikona maly-kos" aria-label={`Nenavrhovať ${t.popis}`} title="Nenavrhovať" onClick={() => skry(t.id)}>×</button>
              </div>
            ))}
          </div>
        </Karta>
      )}

      <Karta titulok="Opakované platby a príjmy">
        {s.length === 0 && <p className="prazdne">Zatiaľ žiadne. Pridaj nájom, predplatné alebo výplatu a uvidíš ich v kalendári na rok dopredu.</p>}
        {s.length > 0 && <p className="popis kp-serie-popis">Priemerne mesačne odíde <b>{kc(mesacne('vydavok'))}</b>{mesacne('prijem') > 0 && <> a príde <b>{kc(mesacne('prijem'))}</b></>}.</p>}
        <div className="kp-serie">{s.map((x) => <Seria key={x.kluc} s={x} data={data} farby={farby} po={po} />)}</div>
      </Karta>
      <p className="popis">Naplánované platby sú riadky v tvojom hárku. Keď platba prejde cez prepojenú banku z rovnakého účtu a s rovnakou sumou, označí sa ako zaplatená sama.</p>

      {formular && <NovaPlatba zaciatok={formular} data={data} onZavri={() => setFormular(null)} po={po} />}
    </>
  );
}

// pruh: plna cast uz prebehla, bledsia este caka; oba pruhy maju rovnaku mierku
function Bilancia({ nazov, hotove, caka, max, druh, slovo }) {
  const sirka = (n) => `${max > 0 ? (n / max) * 100 : 0}%`;
  return (
    <div className={`kp-bilancia ${druh}`}>
      <span>{nazov}</span>
      <div aria-hidden="true"><i style={{ width: sirka(hotove) }} /><i className="caka" style={{ width: sirka(caka) }} /></div>
      <b>{kc(hotove + caka)}</b>
      <small>{hotove > 0 ? `${slovo} ${kc(hotove)}` : ''}</small>
    </div>
  );
}

function Polozka({ p, data, farby, po }) {
  const [uklada, setUklada] = useState(false);
  const prijem = p.typ === 'prijem';
  async function hotovo() {
    setUklada(true);
    try { po((await upravZaznam(harok(p), riadkyZ([p]), p.popis, { hotovo: true }, prijem ? null : p.kategoria)).text); } catch (err) { po(null, err); }
    setUklada(false);
  }
  return (
    <div className="kp-polozka">
      <Znak p={p} farby={farby} />
      <span><b>{p.popis}</b><small>{prijem ? 'Príjem' : p.kategoria}{p.ucet ? ` · ${p.ucet}` : ''}{povodnaSuma(p)}{p.hotovo ? (prijem ? ' · prijaté' : ' · zaplatené') : p.meska ? ' · po termíne' : ''}</small></span>
      <b className={prijem ? 'kp-plus' : ''}>{prijem ? '+' : '−'} {kc(p.suma)}</b>
      {!p.hotovo && (
        <div className="platba-akcie">
          <button className="maly" disabled={uklada} onClick={hotovo}>{uklada ? '…' : prijem ? 'Prijaté' : 'Zaplatené'}</button>
          <UpravitTlacidlo p={p} data={data} onUpravene={po} />
          <ZmazatTlacidlo p={p} harok={harok(p)} onZmazane={po} />
        </div>
      )}
    </div>
  );
}

function Seria({ s, data, farby, po }) {
  const [stav, setStav] = useState(null);
  const [uprava, setUprava] = useState(false);
  const zmenitelne = s.buduce.length ? s.buduce : s.polozky;
  const o = opakovanie(s.opakovanie);
  // kruh okolo znaku sa plni, ako sa blizi dalsia platba
  const dni = s.buduce.length ? dniDo(s.datum) : 0;
  const podiel = Math.max(0.04, Math.min(1, 1 - dni / (o.dni || (o.mesiace || 1) * 30)));

  async function sprav(co, f) {
    setStav(co);
    try { po((await f()).text); } catch (err) { po(null, err); }
    setStav(null);
  }
  const zmaz = () => {
    const n = zmenitelne.length;
    if (!window.confirm(`Zrušiť „${s.popis}“?\n\nZ hárku sa zmaže ${sklonuj(n, 'naplánovaný riadok', 'naplánované riadky', 'naplánovaných riadkov')}. Už zaplatené platby ostanú.`)) return;
    sprav('maze', () => zmazZaznam(harok(s), riadkyZ(zmenitelne), s.popis, s.typ === 'prijem' ? null : s.kategoria));
  };
  const predlz = () => {
    const prvy = termin(s.posledna, s.opakovanie, 1, s.den);
    sprav('predlzuje', () => naplanujPlatby(harok(s), s.popis, { suma: jeCudziaMena(s) ? s.sumaPovodna : s.suma, mena: s.mena || 'CZK', kurz: data.kurzy?.[s.mena || 'CZK'],
      kategoria: s.kategoria, ucet: s.ucet, opakovanie: s.opakovanie, datumy: terminy(prvy, s.opakovanie, null, s.den) }));
  };
  return (
    <div className="kp-seria">
      <Znak p={s} farby={farby} velkost={44} podiel={podiel} />
      <span className="kp-seria-text">
        <b>{s.popis}</b>
        <small>{s.buduce.length ? `${datumKratko(s.datum)}, ${kedy(s.datum)}` : `posledná bola ${datumKratko(s.posledna)}`}</small>
      </span>
      <span className="kp-seria-suma"><b className={s.typ === 'prijem' ? 'kp-plus' : ''}>{s.typ === 'prijem' ? '+' : '−'} {kc(s.suma)}</b><small>{jeCudziaMena(s) ? `${kc(s.sumaPovodna, s.mena)} ` : ''}{o.skratka}</small></span>
      <div className="kp-seria-dole">
        <small>do {celyDatum(s.posledna)}</small>
        {s.konci && <button className="link kp-predlzit" disabled={!!stav} onClick={predlz}>{stav === 'predlzuje' ? 'Predlžujem…' : 'Predĺžiť'}</button>}
        <span />
        <button className="ikona maly-kos" aria-label={`Upraviť všetky budúce platby ${s.popis}`} title="Upraviť" disabled={!!stav} onClick={() => setUprava(true)}><IconPero /></button>
        <button className="ikona maly-kos" aria-label={`Zrušiť ${s.popis}`} title="Zrušiť" disabled={!!stav} onClick={zmaz}>{stav === 'maze' ? '…' : <IconKos />}</button>
      </div>
      {uprava && <UpravaSerie s={s} polozky={zmenitelne} data={data} onZavri={() => setUprava(false)} po={po} />}
    </div>
  );
}

function Dialog({ titulok, onZavri, onUloz, stav, tlacidlo, children }) {
  const dlg = useRef(null);
  useEffect(() => { dlg.current?.showModal(); }, []);
  return (
    <dialog ref={dlg} className="uprava" onClose={onZavri}>
      <form onSubmit={(e) => { e.preventDefault(); onUloz(); }}>
        <h2>{titulok}</h2>
        {children}
        {stav && stav !== 'uklada' && <p className="kp-sprava chyba" role="alert">{stav}</p>}
        <div className="uprava-tlacidla">
          <button type="button" className="sekundarne" onClick={onZavri}>Zrušiť</button>
          <button className="primarne male" disabled={stav === 'uklada'}>{stav === 'uklada' ? 'Ukladám…' : tlacidlo}</button>
        </div>
      </form>
    </dialog>
  );
}

const cislo = (v) => Number(String(v).replace(/\s/g, '').replace(',', '.'));

function NovaPlatba({ zaciatok, data, onZavri, po }) {
  const ucty = data.ucty || [];
  const kategorie = data.zoznamKategorii?.length ? data.zoznamKategorii : ['Predplatné', 'Bývanie', 'Splátky', 'Ostatné'];
  const [f, setF] = useState({ ...zaciatok, do: '',
    kategoria: zaciatok.kategoria || (kategorie.includes('Predplatné') ? 'Predplatné' : kategorie[0]), ucet: zaciatok.ucet || ucty[0]?.nazov || '' });
  const [stav, setStav] = useState(null);
  const zmen = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  // mena sa predvyplni podla uctu, da sa zmenit
  const zmenUcet = (e) => { const u = ucty.find((x) => x.nazov === e.target.value); setF((x) => ({ ...x, ucet: e.target.value, mena: u?.mena || x.mena })); };
  const meny = [...new Set(['CZK', ...Object.keys(data.kurzy || {})])];
  const datumy = terminy(f.prvy, f.opakovanie, f.do);
  const prijem = f.typ === 'prijem';

  async function uloz() {
    const suma = cislo(f.suma);
    if (!f.popis.trim()) return setStav('Napíš názov.');
    if (!(suma > 0)) return setStav('Suma musí byť kladné číslo.');
    if (!datumy.length) return setStav(f.prvy ? 'Koniec je skôr ako prvý termín.' : 'Vyber dátum.');
    setStav('uklada');
    try {
      const r = await naplanujPlatby(harok(f), f.popis.trim(), { suma, mena: f.mena, kurz: data.kurzy?.[f.mena], kategoria: prijem ? null : f.kategoria, ucet: f.ucet, opakovanie: f.opakovanie, datumy });
      onZavri();
      po(r.text);
    } catch (err) {
      setStav(err.message);
      if (err.name === 'AuthError') { onZavri(); po(null, err); }
    }
  }
  return (
    <Dialog titulok="Naplánovať platbu" tlacidlo="Naplánovať" onZavri={onZavri} onUloz={uloz} stav={stav}>
      <div className="segment kp-segment" role="group" aria-label="Druh">
        <button type="button" aria-pressed={!prijem} onClick={() => setF({ ...f, typ: 'vydavok' })}>Mám zaplatiť</button>
        <button type="button" aria-pressed={prijem} onClick={() => setF({ ...f, typ: 'prijem' })}>Má mi prísť</button>
      </div>
      <label className="pole">Názov<input value={f.popis} onChange={zmen('popis')} placeholder={prijem ? 'napr. Výplata' : 'napr. Netflix'} maxLength={80} /></label>
      <div className="uprava-2">
        <label className="pole">Suma<input inputMode="decimal" value={f.suma} onChange={zmen('suma')} /></label>
        <label className="pole">Mena<select value={f.mena} onChange={zmen('mena')}>{meny.map((m) => <option key={m}>{m}</option>)}</select></label>
      </div>
      <div className="uprava-2">
        <label className="pole">Opakovanie<select value={f.opakovanie} onChange={zmen('opakovanie')}>{OPAKOVANIE.map((o) => <option key={o.id} value={o.id}>{o.nazov}</option>)}</select></label>
        <label className="pole">{f.opakovanie === 'raz' ? 'Dátum' : 'Prvý termín'}<input type="date" value={f.prvy} onChange={zmen('prvy')} /></label>
      </div>
      <div className={prijem ? '' : 'uprava-2'}>
        {!prijem && <label className="pole">Kategória<select value={f.kategoria} onChange={zmen('kategoria')}>{[...new Set([f.kategoria, ...kategorie])].map((k) => <option key={k}>{k}</option>)}</select></label>}
        <label className="pole">Účet<select value={f.ucet} onChange={zmenUcet}>{[...new Set([f.ucet, ...ucty.map((u) => u.nazov)])].map((u) => <option key={u}>{u}</option>)}</select></label>
      </div>
      {f.opakovanie !== 'raz' && <label className="pole">Koniec (nepovinné)<input type="date" value={f.do} min={f.prvy} onChange={zmen('do')} /></label>}
      {datumy.length > 1 && <p className="popis">Do hárku pribudne {sklonuj(datumy.length, 'platba', 'platby', 'platieb')}, posledná {celyDatum(datumy[datumy.length - 1])}.{!f.do && ' Neskôr sa to dá jedným ťuknutím predĺžiť.'}</p>}
    </Dialog>
  );
}

function UpravaSerie({ s, polozky, data, onZavri, po }) {
  const povodna = String(jeCudziaMena(s) ? s.sumaPovodna : s.suma);
  const poDnoch = s.opakovanie === 'tyzdenne';
  const [f, setF] = useState({ popis: s.popis, suma: povodna, den: String(s.den), kategoria: s.kategoria || '', ucet: s.ucet || '' });
  const [stav, setStav] = useState(null);
  const zmen = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  async function uloz() {
    const zmeny = {};
    if (f.popis.trim() && f.popis.trim() !== s.popis) zmeny.popis = f.popis.trim();
    if (f.suma !== povodna) { if (!(cislo(f.suma) > 0)) return setStav('Suma musí byť kladné číslo.'); zmeny.suma = cislo(f.suma); }
    if (!poDnoch && Number(f.den) !== s.den) { const d = Number(f.den); if (!(Number.isInteger(d) && d >= 1 && d <= 31)) return setStav('Deň musí byť 1 až 31.'); zmeny.den = d; }
    if (s.typ !== 'prijem' && f.kategoria !== s.kategoria) zmeny.kategoria = f.kategoria;
    if (f.ucet !== (s.ucet || '')) zmeny.ucet = f.ucet;
    if (!Object.keys(zmeny).length) return onZavri();
    setStav('uklada');
    try {
      const r = await upravSeriu(harok(s), riadkyZ(polozky), s.popis, zmeny, s.typ === 'prijem' ? null : s.kategoria);
      onZavri();
      po(r.text);
    } catch (err) {
      setStav(err.message);
      if (err.name === 'AuthError') { onZavri(); po(null, err); }
    }
  }
  return (
    <Dialog titulok="Upraviť opakovanú platbu" tlacidlo="Uložiť" onZavri={onZavri} onUloz={uloz} stav={stav}>
      <p className="popis">Zmení sa {sklonuj(polozky.length, 'budúca platba', 'budúce platby', 'budúcich platieb')}. Jednu konkrétnu uprav v kalendári.</p>
      <label className="pole">Názov<input value={f.popis} onChange={zmen('popis')} maxLength={80} /></label>
      <div className="uprava-2">
        <label className="pole">Suma ({znakMeny(s.mena || 'CZK')})<input inputMode="decimal" value={f.suma} onChange={zmen('suma')} /></label>
        {!poDnoch && <label className="pole">Deň v mesiaci<input inputMode="numeric" value={f.den} onChange={zmen('den')} /></label>}
      </div>
      {s.typ !== 'prijem' && <label className="pole">Kategória<select value={f.kategoria} onChange={zmen('kategoria')}>{[...new Set([f.kategoria, ...(data.zoznamKategorii || [])])].map((k) => <option key={k}>{k}</option>)}</select></label>}
      <label className="pole">Účet<select value={f.ucet} onChange={zmen('ucet')}>{[...new Set([f.ucet, ...(data.ucty || []).map((u) => u.nazov)])].map((u) => <option key={u} value={u}>{u || '–'}</option>)}</select></label>
    </Dialog>
  );
}
