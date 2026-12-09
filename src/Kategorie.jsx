import { useState } from 'react';
import { kc, MESIACE, datumKratko } from './format';
import { Karta } from './Prehlad';

const TYP = { 'Fixné': 'fixný', 'Variabilné': 'variabilný' };

export default function Kategorie({ data }) {
  const [mesiac, setMesiac] = useState(data.tentoMesiac.mesiac);
  if (!data.vydavkyRok) {
    return <div className="obsah uzke"><Karta><p className="prazdne">Táto obrazovka potrebuje novú verziu n8n workflow (v3).</p></Karta></div>;
  }

  const rozpocty = data.rozpocty || {};
  const polozky = data.vydavkyRok.filter((v) => v.mesiac === mesiac);
  const nazvy = [...new Set([...Object.keys(rozpocty), ...polozky.map((p) => p.kategoria)])];
  const kategorie = nazvy.map((k) => {
    const pol = polozky.filter((p) => p.kategoria === k).sort((a, b) => String(a.datum || '').localeCompare(String(b.datum || '')));
    const zaplatene = pol.filter((p) => p.zaplatene).reduce((s, p) => s + p.suma, 0);
    const caka = pol.filter((p) => !p.zaplatene).reduce((s, p) => s + p.suma, 0);
    return { nazov: k, pol, zaplatene, caka, rozpocet: rozpocty[k] || 0, typ: pol.find((p) => p.typ)?.typ };
  }).sort((a, b) => (b.zaplatene + b.caka) - (a.zaplatene + a.caka) || b.rozpocet - a.rozpocet);

  const spoluZapl = kategorie.reduce((s, k) => s + k.zaplatene, 0);
  const spoluCaka = kategorie.reduce((s, k) => s + k.caka, 0);
  const spoluRozp = kategorie.reduce((s, k) => s + k.rozpocet, 0);

  return (
    <div className="obsah uzke">
      <div className="mesiac-prepinac">
        <button className="ikona" aria-label="Predchádzajúci mesiac" disabled={mesiac <= 1} onClick={() => setMesiac(mesiac - 1)}>‹</button>
        <strong>{MESIACE[mesiac - 1]} {data.rok}</strong>
        <button className="ikona" aria-label="Ďalší mesiac" disabled={mesiac >= 12} onClick={() => setMesiac(mesiac + 1)}>›</button>
      </div>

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
              {k.pol.length === 0 && <p className="prazdne">Žiadne platby.</p>}
              {k.pol.map((p, i) => (
                <div key={i} className="riadok">
                  <span>
                    <b>{p.popis}{p.poloziek > 1 ? ` · ${p.poloziek} položiek` : ''}</b>
                    <small>{datumKratko(p.datum)}{p.ucet ? ` · ${p.ucet}` : ''}{p.mena === 'EUR' && p.sumaPovodna ? ` · ${p.sumaPovodna} €` : ''}</small>
                  </span>
                  <span className="kat-suma">
                    <b>{kc(p.suma)}</b>
                    <small className={p.zaplatene ? 'stav-ok' : 'stav-caka'}>{p.zaplatene ? 'zaplatené' : 'čaká'}</small>
                  </span>
                </div>
              ))}
            </div>
          </details>
        );
      })}
      <div className="legenda">
        <span><i style={{ background: 'var(--prijem)' }} />zaplatené</span>
        <span><i className="vzor" />čaká na zaplatenie</span>
        <span><i style={{ background: 'var(--oranzova-text)' }} />hranica rozpočtu</span>
      </div>
    </div>
  );
}
