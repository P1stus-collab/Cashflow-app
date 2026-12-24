import { useEffect, useState } from 'react';
import { kc, MESIACE } from './format';
import { posliText } from './api';
import { Karta, PlatbaRiadok } from './Prehlad';
import { IconCheck } from './icons';
import ZmazatTlacidlo from './Zmazat';
import UpravitTlacidlo from './Uprava';
import Kalendar from './Kalendar';
import Pas, { Bilancia } from './Pas';
import { farbyKategorii } from './Kategorie';

const kluc = (p) => `${p.typ}-${(p.riadky || [p.riadok]).join(',')}`;

export default function Platby({ data, kalendar, onTab, onZapisane }) {
  const [stav, setStav] = useState({});
  const [zmazane, setZmazane] = useState(new Set());
  // po obnoveni dat sa cisla riadkov posunu -> skryvanie zmazanych uz netreba
  useEffect(() => setZmazane(new Set()), [data]);
  const [sprava, setSprava] = useState(null);
  const cur = data.tentoMesiac.mesiac;
  const mm = String(cur).padStart(2, '0');
  const vidno = (p) => !zmazane.has(kluc(p));

  const vydavky = data.tentoMesiac.cakajuce.filter((p) => p.typ === 'vydavok').filter(vidno);
  const prijmy = data.tentoMesiac.cakajuce.filter((p) => p.typ === 'prijem').filter(vidno);
  const spolu = vydavky.reduce((s, p) => s + p.suma, 0);
  const pride = prijmy.reduce((s, p) => s + p.suma, 0);
  const m = data.mesiace[cur - 1];
  const max = Math.max(m.prijate + pride, m.zaplatene + spolu);
  const farby = farbyKategorii(data);
  const prebehlo = [
    ...(data.vydavkyRok || []).filter((v) => v.mesiac === cur && v.zaplatene).map((v) => ({ ...v, typ: 'vydavok' })),
    ...(data.prijmyRok || []).filter((v) => v.mesiac === cur && v.prijate).map((v) => ({ ...v, typ: 'prijem', zaplatene: true })),
  ].filter(vidno).sort((a, b) => String(b.datum || '').localeCompare(String(a.datum || '')));

  async function potvrd(p, k) {
    setStav((s) => ({ ...s, [k]: { posiela: true } }));
    const prikaz = p.typ === 'prijem'
      ? `dostal som príjem ${p.popis} (mesiac ${mm})`
      : `zaplatil som ${p.popis} (kategória ${p.kategoria}${p.dlh ? `, dlh ${p.dlh}` : ''}, mesiac ${mm})`;
    try {
      const r = await posliText(prikaz);
      setStav((s) => ({ ...s, [k]: { text: r.text, ok: r.ok } }));
      onZapisane?.();
    } catch (err) {
      setStav((s) => ({ ...s, [k]: { text: err.message, ok: false } }));
      if (err.name === 'AuthError') onZapisane?.(err);
    }
  }

  const poZmazani = (p) => (text, err) => {
    if (err) return onZapisane?.(err);
    setZmazane((z) => new Set(z).add(kluc(p)));
    setSprava(text);
    onZapisane?.();
  };

  const poUprave = (text, err) => {
    if (err) return onZapisane?.(err);
    setSprava(text);
    onZapisane?.();
  };

  const akcie = (p, k, popisTlacidla) => (
    <div className="platba-akcie">
      {popisTlacidla && (stav[k]?.ok
        ? <span className="hotovo"><IconCheck /></span>
        : <button className="maly" disabled={stav[k]?.posiela} onClick={() => potvrd(p, k)}>{stav[k]?.posiela ? '…' : popisTlacidla}</button>)}
      <UpravitTlacidlo p={p} data={data} onUpravene={poUprave} />
      <ZmazatTlacidlo p={p} harok={p.typ === 'prijem' ? 'prijmy' : 'vydavky'} onZmazane={poZmazani(p)} />
    </div>
  );

  const riadok = (p, popisTlacidla) => {
    const k = kluc(p);
    return (
      <div key={k}>
        <PlatbaRiadok p={p} farby={farby} akcia={akcie(p, k, popisTlacidla)} />
        {stav[k]?.text && <p className={`odpoved-mala ${stav[k].ok ? '' : 'chyba'}`}>{stav[k].text}</p>}
      </div>
    );
  };

  const prepinac = (
    <div className="segment kp-prepinac" role="group" aria-label="Zobrazenie platieb">
      <button aria-pressed={!kalendar} onClick={() => onTab('platby')}>Tento mesiac</button>
      <button aria-pressed={!!kalendar} onClick={() => onTab('kalendar')}>Kalendár</button>
    </div>
  );
  if (kalendar) return <div className="obsah">{prepinac}<Kalendar data={data} onZapisane={onZapisane} /></div>;

  return (
    <div className="obsah">
      {prepinac}
      <Pas popis={`Súhrn: ${MESIACE[cur - 1]} ${data.rok}`}>
        <div className="pas-hore"><h2>{MESIACE[cur - 1]} <span>{data.rok}</span></h2></div>
        <Bilancia nazov="Príjmy" hotove={m.prijate} caka={pride} max={max} druh="prijem" slovo="prišlo" />
        <Bilancia nazov="Výdavky" hotove={m.zaplatene} caka={spolu} max={max} druh="vydavok" slovo="zaplatené" />
        <p>{vydavky.length === 0 ? 'Všetko je zaplatené.' : <>{vydavky.length} {vydavky.length === 1 ? 'platba čaká' : vydavky.length <= 4 ? 'platby čakajú' : 'platieb čaká'} na zaplatenie, spolu <b>{kc(spolu)}</b></>}</p>
      </Pas>

      {sprava && <p className="odpoved-mala bez-odsadenia" role="status">{sprava}</p>}

      <div className="platby-stlpce">
        <div>
          <Karta titulok="Čaká na zaplatenie">
            {vydavky.length === 0 && <p className="prazdne">Všetko zaplatené 🎉</p>}
            <div>{vydavky.map((p) => riadok(p, 'Zaplatené'))}</div>
          </Karta>
          <Karta titulok="Očakávané príjmy">
            {prijmy.length === 0 && <p className="prazdne">Tento mesiac už žiadny príjem nečakáš.</p>}
            <div>{prijmy.map((p) => riadok(p, 'Prijaté'))}</div>
          </Karta>
        </div>
        {(data.vydavkyRok || data.prijmyRok) && (
          <Karta titulok="Už prebehlo">
            {prebehlo.length === 0 && <p className="prazdne">Tento mesiac zatiaľ nič.</p>}
            <div>{prebehlo.map((p) => riadok(p, null))}</div>
          </Karta>
        )}
      </div>

      <p className="popis">„Zaplatené“ / „Prijaté“ označí riadok v hárku ako hotový. Ceruzka záznam upraví (suma, dátum, kategória, účet). Kôš riadok z hárku natrvalo zmaže (pri bločku všetky jeho položky). Staršie mesiace nájdeš v Kategóriách.</p>
    </div>
  );
}
