import { useEffect, useState } from 'react';
import { kc, MESIACE, datumKratko } from './format';
import { Karta } from './Prehlad';
import ZmazatTlacidlo from './Zmazat';
import UpravitTlacidlo from './Uprava';
import { nastavRozpocet } from './api';
import { IconLupa } from './icons';
import SpravaKategorii from './SpravaKategorii';

const TYP = { 'Fixné': 'fixný', 'Variabilné': 'variabilný' };

export default function Kategorie({ data, onZapisane }) {
  const [mesiac, setMesiac] = useState(data.tentoMesiac.mesiac);
  const [zmazane, setZmazane] = useState(new Set());
  const [hladaj, setHladaj] = useState('');
  const [sprava, setSprava] = useState(null);
  // po obnoveni dat sa cisla riadkov posunu -> skryvanie zmazanych uz netreba
  useEffect(() => setZmazane(new Set()), [data]);
  const rozpocty = data.rozpocty || {};
  const plne = Boolean(data.vydavkyRok);
  const polozky = (plne ? data.vydavkyRok.filter((v) => v.mesiac === mesiac) : zakladne(data)).filter((v) => !zmazane.has(v.riadok));
  const nazvy = [...new Set([...(data.zoznamKategorii || []), ...Object.keys(rozpocty), ...polozky.map((p) => p.kategoria)])];
  const kategorie = nazvy.map((k) => {
    const pol = polozky.filter((p) => p.kategoria === k).sort((a, b) => String(a.datum || '').localeCompare(String(b.datum || '')));
    const zaplatene = pol.filter((p) => p.zaplatene).reduce((s, p) => s + p.suma, 0);
    const caka = pol.filter((p) => !p.zaplatene).reduce((s, p) => s + p.suma, 0);
    return { nazov: k, pol, zaplatene, caka, rozpocet: rozpocty[k] || 0, typ: pol.find((p) => p.typ)?.typ };
  }).sort((a, b) => (b.zaplatene + b.caka) - (a.zaplatene + a.caka) || b.rozpocet - a.rozpocet);

  const poZmene = (text, err) => {
    if (err) return onZapisane?.(err);
    if (text) setSprava(text);
    onZapisane?.();
  };

  const spoluZapl = kategorie.reduce((s, k) => s + k.zaplatene, 0);
  const spoluCaka = kategorie.reduce((s, k) => s + k.caka, 0);
  const spoluRozp = kategorie.reduce((s, k) => s + k.rozpocet, 0);

  return (
    <div className="obsah uzke">
      <div className="mesiac-prepinac">
        <button className="ikona" aria-label="Predchádzajúci mesiac" disabled={!plne || mesiac <= 1} onClick={() => setMesiac(mesiac - 1)}>‹</button>
        <strong>{MESIACE[mesiac - 1]} {data.rok}</strong>
        <button className="ikona" aria-label="Ďalší mesiac" disabled={!plne || mesiac >= 12} onClick={() => setMesiac(mesiac + 1)}>›</button>
      </div>

      {plne && (
        <label className="hladanie">
          <IconLupa />
          <input type="search" placeholder="Hľadať v celom roku (napr. Lidl)" value={hladaj} onChange={(e) => setHladaj(e.target.value)} aria-label="Hľadať platbu" />
        </label>
      )}
      {sprava && <p className="odpoved-mala" role="status">{sprava}</p>}

      {hladaj.trim() ? <Vysledky data={data} hladaj={hladaj} onZmena={poZmene} /> : <>
      <div className="suhrn-tmavy suhrn-3">
        <div><span>Zaplatené</span><b>{kc(spoluZapl)}</b></div>
        <div><span>Ešte čaká</span><b>{kc(spoluCaka)}</b></div>
        <div><span>Rozpočet</span><b>{spoluRozp ? kc(spoluRozp) : '–'}</b></div>
      </div>

      {kategorie.length === 0 && <Karta><p className="prazdne">V tomto mesiaci nie sú žiadne výdavky.</p></Karta>}

      {kategorie.map((k) => {
        const spolu = k.zaplatene + k.caka;
        const strop = Math.max(k.rozpocet, spolu, 1);
        const prekrocene = k.rozpocet > 0 && spolu > k.rozpocet;
        return (
          <details key={k.nazov} className="karta kat-karta">
            <summary>
              <div className="kat-hlavicka">
                <span className="kat-nazov">{k.nazov}{k.typ && <em>{TYP[k.typ] || k.typ}</em>}</span>
                <b>{kc(spolu)}{k.rozpocet > 0 && <small> / {kc(k.rozpocet)}</small>}</b>
              </div>
              <div className="kat-bar" role="img" aria-label={`Zaplatené ${kc(k.zaplatene)}, čaká ${kc(k.caka)}${k.rozpocet ? `, rozpočet ${kc(k.rozpocet)}` : ''}`}>
                <div className="kat-zapl" style={{ width: `${(k.zaplatene / strop) * 100}%` }} />
                <div className="kat-caka" style={{ width: `${(k.caka / strop) * 100}%` }} />
                {k.rozpocet > 0 && spolu > k.rozpocet && <div className="kat-limit" style={{ left: `${(k.rozpocet / strop) * 100}%` }} />}
              </div>
              <div className="kat-pata">
                <span>{k.pol.length} {k.pol.length === 1 ? 'platba' : k.pol.length < 5 && k.pol.length > 0 ? 'platby' : 'platieb'}{k.caka > 0 ? ` · čaká ${kc(k.caka)}` : ''}</span>
                {k.rozpocet > 0 && (prekrocene
                  ? <span className="prekrocene">prekročené o {kc(spolu - k.rozpocet)}</span>
                  : <span>zostáva {kc(k.rozpocet - spolu)}</span>)}
              </div>
            </summary>
            <div className="kat-zoznam">
              {plne && <RozpocetEdit kategoria={k.nazov} rozpocet={k.rozpocet} onUlozene={poZmene} />}
              {k.pol.length === 0 && <p className="prazdne">Žiadne platby.</p>}
              {k.pol.map((p, i) => (
                <div key={i} className="riadok">
                  <span>
                    <b>{p.popis}{p.poloziek > 1 ? ` · ${p.poloziek} položiek` : ''}</b>
                    <small>{datumKratko(p.datum)}{p.ucet ? ` · ${p.ucet}` : ''}{p.mena === 'EUR' && p.sumaPovodna ? ` · ${p.sumaPovodna} €` : ''}</small>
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
      {plne && <div className="kat-sprava"><SpravaKategorii data={data} onZmena={poZmene} /></div>}
      {!plne && <p className="popis">Zjednodušené zobrazenie – zoznam jednotlivých platieb, rozpočty a ostatné mesiace ukáže až n8n v3.</p>}
      <div className="legenda">
        <span><i style={{ background: 'var(--prijem)' }} />zaplatené</span>
        <span><i className="vzor" />čaká na zaplatenie</span>
        <span><i style={{ background: 'var(--oranzova-text)' }} />hranica rozpočtu</span>
      </div>
      </>}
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
