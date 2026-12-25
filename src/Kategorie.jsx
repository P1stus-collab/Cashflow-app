import { useEffect, useState } from 'react';
import { kc, datumKratko, povodnaSuma } from './format';
import { KolacGraf } from './charts';
import { PREDVOLBY, rozsah, predosle, vRozsahu, mimoDat, odhadniDenVyplaty, dniMedzi, iso } from './obdobie';
import { Karta } from './Prehlad';
import ZmazatTlacidlo from './Zmazat';
import UpravitTlacidlo from './Uprava';
import { nastavRozpocet } from './api';
import { IconLupa } from './icons';
import SpravaKategorii from './SpravaKategorii';
import Znak from './Znak';
import Pas, { Bilancia } from './Pas';

const TYP = { 'Fixné': 'fixný', 'Variabilné': 'variabilný' };

// farby kategorii v grafe (ulozene v tomto zariadeni)
export const PALETA = ['#1D4ED8', '#EA7A2E', '#0F8A7E', '#8B5CF6', '#E3B341', '#DB4F8B', '#C2410C', '#3F7D20', '#0891B2', '#9AA1AC'];
const KLUC_FARBY = 'cf-farby-kategorii';
const KLUC_VYPLATA = 'cf-den-vyplaty';
const KLUC_OBDOBIE = 'cf-obdobie-kategorii';
const KLUC_ZORADENIE = 'cf-zoradenie-platieb';
const citaj = (k, z) => { try { return JSON.parse(localStorage.getItem(k)) ?? z; } catch { return z; } };
const zapis = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sukromny rezim */ } };

export function farbaKategorie(nazov, poradie, vlastne) {
  if (vlastne?.[nazov]) return vlastne[nazov];
  if (/^ostatn/i.test(nazov)) return '#9AA1AC';
  const i = Math.max(0, poradie.indexOf(nazov));
  return PALETA[i % (PALETA.length - 1)];
}

// farby kategorii rovnake ako v kolacovom grafe (aj vlastne, ulozene v zariadeni)
export function farbyKategorii(data) {
  const vlastne = citaj(KLUC_FARBY, {});
  const poradie = [...new Set([...(data.zoznamKategorii || []), ...Object.keys(data.rozpocty || {}), ...(data.vydavkyRok || []).map((p) => p.kategoria)])];
  return (nazov) => farbaKategorie(nazov, poradie, vlastne);
}

const pocetPlatieb = (n) => `${n} ${n === 1 ? 'platba' : n < 5 && n > 0 ? 'platby' : 'platieb'}`;
const percento = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

export default function Kategorie({ data, onZapisane }) {
  const dnes = new Date(`${data.dnes || iso(new Date())}T00:00`);
  const [obdobie, setObdobieState] = useState(() => {
    const o = citaj(KLUC_OBDOBIE, null);
    return o && o.druh ? { ...o, posun: 0 } : { druh: 'mesiac', posun: 0 };
  });
  const [denVyplaty, setDenVyplatyState] = useState(() => citaj(KLUC_VYPLATA, null) || odhadniDenVyplaty(data.prijmyRok));
  const [farby, setFarby] = useState(() => citaj(KLUC_FARBY, {}));
  const [vybrana, setVybrana] = useState(null);
  const [zmazane, setZmazane] = useState(new Set());
  const [zoradenie, setZoradenie] = useState(() => citaj(KLUC_ZORADENIE, 'datum'));
  const [hladaj, setHladaj] = useState('');
  const [sprava, setSprava] = useState(null);
  // po obnoveni dat sa cisla riadkov posunu -> skryvanie zmazanych uz netreba
  useEffect(() => setZmazane(new Set()), [data]);

  const setObdobie = (o) => { setObdobieState(o); setVybrana(null); zapis(KLUC_OBDOBIE, { druh: o.druh, od: o.od, do: o.do }); };
  const setDenVyplaty = (d) => { setDenVyplatyState(d); zapis(KLUC_VYPLATA, d); };
  const nastavFarbu = (k, f) => { const n = { ...farby, [k]: f }; setFarby(n); zapis(KLUC_FARBY, n); };

  const rozpocty = data.rozpocty || {};
  const plne = Boolean(data.vydavkyRok);
  const r = plne ? rozsah(obdobie, dnes, data.rok, denVyplaty) : rozsah({ druh: 'mesiac', posun: 0 }, dnes, data.rok);
  const vsetky = (plne ? data.vydavkyRok : zakladne(data)).filter((v) => !zmazane.has(v.riadok));
  const polozky = plne ? vRozsahu(vsetky, r, data.rok) : vsetky;
  const poradie = [...new Set([...(data.zoznamKategorii || []), ...Object.keys(rozpocty), ...vsetky.map((p) => p.kategoria)])];
  const nazvy = [...new Set([...(data.zoznamKategorii || []), ...Object.keys(rozpocty), ...polozky.map((p) => p.kategoria)])];
  const kategorie = nazvy.map((k) => {
    const pol = polozky.filter((p) => p.kategoria === k).sort((a, b) => (zoradenie === 'suma' ? b.suma - a.suma : 0) || String(a.datum || '').localeCompare(String(b.datum || '')));
    const zaplatene = pol.filter((p) => p.zaplatene).reduce((s, p) => s + p.suma, 0);
    const caka = pol.filter((p) => !p.zaplatene).reduce((s, p) => s + p.suma, 0);
    const mesacny = rozpocty[k] || 0;
    return { nazov: k, pol, zaplatene, caka, spolu: zaplatene + caka, mesacny, rozpocet: Math.round(mesacny * r.mesiacov), typ: pol.find((p) => p.typ)?.typ, farba: farbaKategorie(k, poradie, farby) };
  }).sort((a, b) => b.spolu - a.spolu || b.rozpocet - a.rozpocet);

  const poZmene = (text, err) => {
    if (err) return onZapisane?.(err);
    if (text) setSprava(text);
    onZapisane?.();
  };

  const spoluZapl = kategorie.reduce((s, k) => s + k.zaplatene, 0);
  const spoluCaka = kategorie.reduce((s, k) => s + k.caka, 0);
  const spolu = spoluZapl + spoluCaka;
  const spoluRozp = kategorie.reduce((s, k) => s + k.rozpocet, 0);
  const zostavaRozp = kategorie.filter((k) => k.rozpocet > 0).reduce((s, k) => s + k.rozpocet - k.spolu, 0);
  const sMinutim = kategorie.filter((k) => k.spolu > 0);
  const mimo = plne && mimoDat(r, data.rok);

  // porovnanie s predoslym rovnako dlhym obdobim (len ak su data)
  const pr = predosle(r);
  const prOk = plne && !mimoDat(pr, data.rok) && pr.do < dnes;
  const prSpolu = prOk ? vRozsahu(vsetky, pr, data.rok).reduce((s, p) => s + p.suma, 0) : 0;
  const zmena = prOk && prSpolu > 0 ? Math.round(((spolu - prSpolu) / prSpolu) * 100) : null;

  const top = sMinutim[0];
  const preRozp = kategorie.filter((k) => k.rozpocet > 0 && k.spolu > k.rozpocet).sort((a, b) => (b.spolu - b.rozpocet) - (a.spolu - a.rozpocet))[0];
  const otvorKategoriu = (k) => {
    setVybrana(k);
    if (k) requestAnimationFrame(() => document.getElementById(`kat-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };

  return (
    <div className="obsah">
      <Pas popis={`Výdavky: ${r.nazov}`}>
        {plne ? <ObdobieVyber obdobie={obdobie} setObdobie={setObdobie} r={r} dnes={dnes} rok={data.rok} denVyplaty={denVyplaty} setDenVyplaty={setDenVyplaty} /> : <div className="pas-hore"><h2>{r.nazov}</h2></div>}
        <Bilancia nazov="Výdavky" hotove={spoluZapl} caka={spoluCaka} max={Math.max(spolu, spoluRozp)} druh="vydavok" slovo={spoluCaka > 0 ? 'zaplatené' : ''} />
        {spoluRozp > 0 && <Bilancia nazov="Rozpočet" hotove={spoluRozp} max={Math.max(spolu, spoluRozp)} druh="rozpocet" />}
        {spoluRozp > 0 && <p>{zostavaRozp >= 0 ? 'V kategóriách s rozpočtom zostáva' : 'Kategórie s rozpočtom sú spolu prekročené o'} <b>{kc(Math.abs(zostavaRozp))}</b></p>}
      </Pas>
      {!plne && <p className="popis">Zjednodušené zobrazenie – len tento mesiac. Výber obdobia, rozpočty a jednotlivé platby ukáže až n8n v3.</p>}
      {mimo && <p className="upozornenie-info">Appka má zatiaľ dáta len za rok {data.rok}, takže časť obdobia mimo neho je prázdna.</p>}

      <div className="rad">
        <Karta titulok="Na čo míňaš" className="kolac-karta" akcia={zmena != null && <span className={`zmena-stitok ${zmena > 0 ? 'hore' : 'dole'}`} title="oproti rovnako dlhému obdobiu pred tým">{zmena > 0 ? '+' : ''}{zmena} % oproti predošlému</span>}>
          {spolu > 0 ? <>
            <KolacGraf polozky={sMinutim.map((k) => ({ nazov: k.nazov, suma: k.spolu, farba: k.farba }))} stred={kc(spolu)} podStred={r.nazov}
              vybrana={vybrana} onVyber={otvorKategoriu} />
            {top && <p className="postreh">Najviac ide na <b>{top.nazov.toLowerCase()} ({percento(top.spolu, spolu)} %)</b>.
              {preRozp ? <> Rozpočet prekračuje <b>{preRozp.nazov.toLowerCase()}</b> o {kc(preRozp.spolu - preRozp.rozpocet)}.</> : spoluRozp > 0 ? ' Všetky rozpočty sú zatiaľ v poriadku.' : ''}</p>}
            <p className="popis">Klikni na výsek a otvorí sa zoznam platieb z danej kategórie.</p>
          </> : <p className="prazdne">V tomto období nie sú žiadne výdavky.</p>}
        </Karta>

        <section className="karta siroka kat-zoznam-karta">
          <div className="karta-hlavicka zalomit"><h2>Kategórie a rozpočty</h2>{plne && <SpravaKategorii data={data} onZmena={poZmene} />}</div>
          {plne && (
            <label className="hladanie">
              <IconLupa />
              <input type="search" placeholder="Hľadať v celom roku (napr. Lidl)" value={hladaj} onChange={(e) => setHladaj(e.target.value)} aria-label="Hľadať platbu" />
            </label>
          )}
          {sprava && <p className="odpoved-mala" role="status">{sprava}</p>}
          {hladaj.trim() ? <Vysledky data={data} hladaj={hladaj} onZmena={poZmene} /> : <>
          {kategorie.length === 0 && <p className="prazdne">V tomto období nie sú žiadne výdavky.</p>}
          {kategorie.map((k) => {
            const strop = Math.max(k.rozpocet, k.spolu, 1);
            const prekrocene = k.rozpocet > 0 && k.spolu > k.rozpocet;
            return (
              <details key={k.nazov} id={`kat-${k.nazov}`} className={`kat-karta ${vybrana === k.nazov ? 'vybrana' : ''}`} open={vybrana === k.nazov}
                onToggle={(e) => { if (e.currentTarget.open && vybrana !== k.nazov) setVybrana(k.nazov); if (!e.currentTarget.open && vybrana === k.nazov) setVybrana(null); }}>
                <summary>
                  <Znak p={{ popis: k.nazov, kategoria: k.nazov }} farby={() => k.farba} velkost={40} />
                  <div className="kat-telo">
                  <div className="kat-hlavicka">
                    <span className="kat-nazov">{k.nazov}{k.typ && <em>{TYP[k.typ] || k.typ}</em>}</span>
                    <span className="kat-cisla"><span className="kat-podiel">{percento(k.spolu, spolu)} %</span><b>{kc(k.spolu)}</b>{k.rozpocet > 0 && <small> / {kc(k.rozpocet)}</small>}</span>
                  </div>
                  <div className="kat-bar" role="img" aria-label={`Zaplatené ${kc(k.zaplatene)}, čaká ${kc(k.caka)}${k.rozpocet ? `, rozpočet ${kc(k.rozpocet)}` : ''}`}>
                    <div className="kat-zapl" style={{ width: `${(k.zaplatene / strop) * 100}%`, background: k.farba }} />
                    <div className="kat-caka" style={{ width: `${(k.caka / strop) * 100}%`, '--farba': k.farba }} />
                    {prekrocene && <div className="kat-limit" style={{ left: `${(k.rozpocet / strop) * 100}%` }} />}
                  </div>
                  <div className="kat-pata">
                    <span>{pocetPlatieb(k.pol.length)}{k.caka > 0 ? ` · čaká ${kc(k.caka)}` : ''}</span>
                    {k.rozpocet > 0 && (prekrocene
                      ? <span className="prekrocene">prekročené o {kc(k.spolu - k.rozpocet)}</span>
                      : <span>zostáva {kc(k.rozpocet - k.spolu)}</span>)}
                  </div>
                  </div>
                </summary>
                <div className="kat-zoznam">
                  <div className="kat-nastavenia">
                    {plne && <RozpocetEdit kategoria={k.nazov} rozpocet={k.mesacny} onUlozene={poZmene} />}
                    <FarbaVyber farba={k.farba} nazov={k.nazov} onZmena={(f) => nastavFarbu(k.nazov, f)} />
                  </div>
                  {k.pol.length === 0 && <p className="prazdne">Žiadne platby.</p>}
                  {k.pol.length > 1 && (
                    <div className="kat-zoradenie">
                      <span>Zoradiť platby</span>
                      <div className="segment" role="group" aria-label="Zoradiť platby">
                        {[['datum', 'Podľa dátumu'], ['suma', 'Od najväčšej']].map(([id, n]) => (
                          <button key={id} type="button" aria-pressed={zoradenie === id} onClick={() => { setZoradenie(id); zapis(KLUC_ZORADENIE, id); }}>{n}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {k.pol.map((p, i) => (
                    <div key={i} className="riadok">
                      <span>
                        <b>{p.popis}{p.poloziek > 1 ? ` · ${p.poloziek} položiek` : ''}</b>
                        <small>{datumKratko(p.datum)}{p.ucet ? ` · ${p.ucet}` : ''}{povodnaSuma(p)}</small>
                      </span>
                      <span className="kat-vpravo">
                        <span className="kat-suma">
                          <b>{kc(p.suma)}</b>
                          <small className={p.zaplatene ? 'stav-ok' : 'stav-caka'}>{p.zaplatene ? 'zaplatené' : 'čaká'}</small>
                        </span>
                        {plne && <UpravitTlacidlo p={{ ...p, typ: 'vydavok' }} data={data} onUpravene={poZmene} />}
                        {plne && <ZmazatTlacidlo p={p} harok="vydavky" onZmazane={(t, err) => { if (err) return onZapisane?.(err); setZmazane((z) => new Set(z).add(p.riadok)); onZapisane?.(); }} />}
                      </span>
                    </div>
                  ))}
                </div>
              </details>
            );
          })}
          {r.mesiacov !== 1 && spoluRozp > 0 && <p className="popis">Rozpočty sú mesačné, pre vybrané obdobie sa násobia počtom mesiacov ({Math.round(r.mesiacov * 10) / 10}).</p>}
          <div className="legenda">
            <span><i style={{ background: 'var(--text3)' }} />zaplatené (farba kategórie)</span>
            <span><i className="vzor" />čaká na zaplatenie</span>
            <span><i style={{ background: 'var(--oranzova-text)' }} />hranica rozpočtu</span>
          </div>
          </>}
        </section>
      </div>
    </div>
  );
}

function ObdobieVyber({ obdobie, setObdobie, r, dnes, rok, denVyplaty, setDenVyplaty }) {
  const aktivna = obdobie.druh === 'mesiac' ? (obdobie.posun === -1 ? 'minuly' : obdobie.posun === 0 ? 'mesiac' : null) : obdobie.druh;
  const vyber = (id) => {
    if (id === 'mesiac') return setObdobie({ druh: 'mesiac', posun: 0 });
    if (id === 'minuly') return setObdobie({ druh: 'mesiac', posun: -1 });
    if (id === 'vlastne') return setObdobie({ druh: 'vlastne', posun: 0, od: obdobie.od || iso(r.od), do: obdobie.do || iso(r.do) });
    setObdobie({ druh: id, posun: 0 });
  };
  const sipky = obdobie.druh !== 'vlastne';
  // dalej ako dnes sa ist neda; dozadu len po zaciatok roka, ktory appka pozna
  const dalsiZac = rozsah({ ...obdobie, posun: obdobie.posun + 1 }, dnes, rok, denVyplaty).od;
  const predoslyKon = rozsah({ ...obdobie, posun: obdobie.posun - 1 }, dnes, rok, denVyplaty).do;
  const mozeDalej = sipky && dalsiZac <= dnes;
  const mozeSpat = sipky && predoslyKon.getFullYear() >= rok;
  return (
    <>
      <div className="pas-hore">
        <h2>{obdobie.druh === 'vlastne' ? 'Vlastné obdobie' : r.nazov}</h2>
        {sipky && (
          <div className="pas-sipky">
            <button aria-label="Predošlé obdobie" disabled={!mozeSpat} onClick={() => setObdobie({ ...obdobie, posun: obdobie.posun - 1 })}>‹</button>
            <button aria-label="Ďalšie obdobie" disabled={!mozeDalej} onClick={() => setObdobie({ ...obdobie, posun: obdobie.posun + 1 })}>›</button>
          </div>
        )}
      </div>
      <div className="obdobie-predvolby" role="group" aria-label="Obdobie">
        {PREDVOLBY.map((p) => (
          <button key={p.id} type="button" aria-pressed={aktivna === p.id} onClick={() => vyber(p.id)}>{p.nazov}</button>
        ))}
      </div>
      {obdobie.druh === 'vlastne' && (
        <div className="obdobie-vlastne">
          <label className="pole">Od<input type="date" value={obdobie.od || ''} min={`${rok}-01-01`} max={obdobie.do || undefined} onChange={(e) => setObdobie({ ...obdobie, od: e.target.value })} /></label>
          <label className="pole">Do<input type="date" value={obdobie.do || ''} min={obdobie.od || undefined} max={`${rok}-12-31`} onChange={(e) => setObdobie({ ...obdobie, do: e.target.value })} /></label>
          <span className="obdobie-dni">{dniMedzi(r.od, r.do)} dní</span>
        </div>
      )}
      {obdobie.druh === 'vyplata' && (
        <label className="obdobie-vyplata">Výplata chodí
          <select value={denVyplaty} onChange={(e) => setDenVyplaty(Number(e.target.value))} aria-label="Deň výplaty">
            {Array.from({ length: 28 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}.</option>)}
          </select>
          dňa v mesiaci
        </label>
      )}
    </>
  );
}

function FarbaVyber({ farba, nazov, onZmena }) {
  return (
    <div className="farba-vyber" role="group" aria-label={`Farba kategórie ${nazov} v grafe`}>
      <span>Farba v grafe</span>
      {PALETA.map((f) => (
        <button key={f} type="button" className="farba-bodka" style={{ background: f }} aria-label={`Farba ${f}`} aria-pressed={f === farba} onClick={() => onZmena(f)} />
      ))}
    </div>
  );
}

// Zalozne data pre stary workflow (v2): sucty zaplatenych za kategoriu + cakajuce platby.
function zakladne(data) {
  const t = data.tentoMesiac;
  const zapl = Object.entries(t.kategorie || {}).map(([kategoria, suma]) => ({ mesiac: t.mesiac, kategoria, suma, zaplatene: true, popis: 'Zaplatené spolu', poloziek: 1 }));
  const caka = (t.cakajuce || []).filter((p) => p.typ === 'vydavok').map((p) => ({ ...p, typ: null, mesiac: t.mesiac, kategoria: p.kategoria || 'Ostatné', zaplatene: false }));
  return [...zapl, ...caka];
}

function RozpocetEdit({ kategoria, rozpocet, onUlozene }) {
  const [hodnota, setHodnota] = useState(rozpocet ? String(rozpocet) : '');
  const [uklada, setUklada] = useState(false);
  useEffect(() => setHodnota(rozpocet ? String(rozpocet) : ''), [rozpocet]);
  const zmenene = hodnota !== (rozpocet ? String(rozpocet) : '');
  async function uloz(e) {
    e.preventDefault();
    setUklada(true);
    try {
      const r = await nastavRozpocet(kategoria, hodnota.trim() === '' ? '' : Number(hodnota.replace(/\s/g, '').replace(',', '.')));
      onUlozene?.(r.text);
    } catch (err) {
      window.alert(err.message);
      if (err.name === 'AuthError') onUlozene?.(null, err);
    } finally { setUklada(false); }
  }
  return (
    <form className="rozpocet-edit" onSubmit={uloz}>
      <span>Mesačný rozpočet</span>
      <input inputMode="numeric" value={hodnota} placeholder="bez rozpočtu" onChange={(e) => setHodnota(e.target.value)} aria-label={`Mesačný rozpočet ${kategoria}`} />
      <span>Kč</span>
      {zmenene && <button className="maly" disabled={uklada}>{uklada ? '…' : 'Uložiť'}</button>}
    </form>
  );
}

// Vysledky hladania v celom roku (vydavky aj prijmy)
function Vysledky({ data, hladaj, onZmena }) {
  const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = norm(hladaj.trim());
  const zhoda = (p) => [p.popis, p.kategoria, p.ucet, p.zdroj].some((x) => norm(x).includes(q));
  const vysledky = [
    ...(data.vydavkyRok || []).filter(zhoda).map((p) => ({ ...p, typ: 'vydavok' })),
    ...(data.prijmyRok || []).filter(zhoda).map((p) => ({ ...p, typ: 'prijem', zaplatene: p.prijate })),
  ].sort((a, b) => String(b.datum || '').localeCompare(String(a.datum || '')));
  const vydavky = vysledky.filter((p) => p.typ === 'vydavok').reduce((s, p) => s + p.suma, 0);
  const prijmy = vysledky.filter((p) => p.typ === 'prijem').reduce((s, p) => s + p.suma, 0);
  return (
    <Karta titulok={`Nájdené: ${vysledky.length}`}>
      <p className="popis">Výdavky spolu <b>{kc(vydavky)}</b>{prijmy ? <> · príjmy <b>{kc(prijmy)}</b></> : null} (rok {data.rok})</p>
      {vysledky.length === 0 && <p className="prazdne">Nič som nenašiel.</p>}
      <div className="kat-zoznam bez-okraja">
        {vysledky.slice(0, 100).map((p) => (
          <div key={`${p.typ}-${p.riadok}`} className="riadok">
            <span>
              <b>{p.popis}{p.poloziek > 1 ? ` · ${p.poloziek} položiek` : ''}</b>
              <small>{datumKratko(p.datum)} · {p.typ === 'prijem' ? 'Príjem' : p.kategoria}{p.ucet ? ` · ${p.ucet}` : ''}</small>
            </span>
            <span className="kat-vpravo">
              <span className="kat-suma">
                <b className={p.typ === 'prijem' ? 'plus' : ''}>{p.typ === 'prijem' ? '+ ' : ''}{kc(p.suma)}</b>
                <small className={p.zaplatene ? 'stav-ok' : 'stav-caka'}>{p.zaplatene ? (p.typ === 'prijem' ? 'prijaté' : 'zaplatené') : 'čaká'}</small>
              </span>
              <UpravitTlacidlo p={p} data={data} onUpravene={onZmena} />
              <ZmazatTlacidlo p={p} harok={p.typ === 'prijem' ? 'prijmy' : 'vydavky'} onZmazane={onZmena} />
            </span>
          </div>
        ))}
      </div>
    </Karta>
  );
}
