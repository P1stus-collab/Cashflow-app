import { kc, kcZnamienko, datumKratko } from './format';
import { MajetokHistoriaGraf } from './charts';
import { Karta } from './Prehlad';
import Pas from './Pas';

const pct = (n) => `${n > 0 ? '+ ' : n < 0 ? '− ' : ''}${Math.abs(n).toLocaleString('sk-SK', { maximumFractionDigits: 1 })} %`;
const kusy = (n) => `${n.toLocaleString('sk-SK', { maximumFractionDigits: n < 1 ? 4 : 2 })} ks`;
const smer = (n) => (n > 0 ? 'zisk' : n < 0 ? 'strata' : '');
const cas = (s) => {
  const d = new Date(s);
  return isNaN(d) ? '' : `${d.getDate()}. ${d.getMonth() + 1}. o ${d.toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' })}`;
};
const OBCHODY = { BUY: 'Nákup', SELL: 'Predaj', DIVIDEND: 'Dividenda', DEPOSIT: 'Vklad', CONTRIBUTION: 'Vklad', WITHDRAWAL: 'Výber', INTEREST: 'Úrok', FEE: 'Poplatok' };

// Prehlad uctu u brokera. Obchody su len informacia, do prijmov a vydavkov sa nepocitaju.
export default function Investicie({ inv }) {
  const spolu = inv.pozicie.reduce((s, p) => s + p.czk, 0);
  const sNakupom = inv.pozicie.filter((p) => p.ziskCzk != null);
  const zisk = sNakupom.reduce((s, p) => s + p.ziskCzk, 0);
  const vlozene = sNakupom.reduce((s, p) => s + p.czk, 0) - zisk;
  const max = Math.max(...inv.pozicie.map((p) => p.czk), 1);
  const body = inv.historia.slice(-90).map((h) => ({ label: datumKratko(h.datum), popis: datumKratko(h.datum), stav: h.czk }));
  return (
    <div className="obsah">
      <Pas popis="Hodnota investícií">
        <div className="pas-hore">
          <div className="pas-cislo">
            <span>Hodnota u brokera</span>
            <b>{kc(inv.czk)}</b>
            {inv.mena !== 'CZK' && <small>{kc(inv.hodnota, inv.mena)}</small>}
          </div>
          {vlozene > 0 && (
            <div className="pas-cislo pas-vpravo">
              <span>{zisk < 0 ? 'Strata' : 'Zisk'} od nákupu</span>
              <b>{kcZnamienko(zisk)}</b>
              <small>{pct((zisk / vlozene) * 100)}</small>
            </div>
          )}
        </div>
        <p>Stav z Trading 212 z {cas(inv.stavK)}</p>
      </Pas>

      <div className="rad">
        <Karta titulok="Pozície" className="siroka">
          {!inv.pozicie.length && <p className="prazdne">Na účte teraz nie sú žiadne pozície.</p>}
          {inv.pozicie.map((p) => (
            <div key={p.symbol} className="pozicia">
              <span><b>{p.nazov}</b><small>{p.symbol}, {kusy(p.kusy)} po {kc(p.cena, p.mena)}</small></span>
              <span className="pozicia-suma"><b>{kc(p.czk)}</b>{p.ziskPct != null && <small className={smer(p.ziskPct)}>{kcZnamienko(p.ziskCzk)} ({pct(p.ziskPct)})</small>}</span>
              <div className="pozicia-pruh">
                <div className="progres" role="img" aria-label={`${Math.round((p.czk / spolu) * 100)} % portfólia`}><div style={{ width: `${(p.czk / max) * 100}%` }} /></div>
                <small className="pozicia-podiel" aria-hidden="true">{p.czk / spolu < 0.01 ? '< 1' : Math.round((p.czk / spolu) * 100)} %</small>
              </div>
            </div>
          ))}
          {inv.pozicie.length > 0 && <p className="popis">Zisk porovnáva dnešnú cenu s priemernou nákupnou cenou. Nezahŕňa zmenu kurzu koruny, dividendy ani už predané pozície. Súčet pozícií sa môže o málo líšiť od hodnoty hore, lebo Trading 212 počíta s iným kurzom.</p>}
        </Karta>
        <div className="stlpec">
          <Karta titulok="Vývoj hodnoty">
            {body.length > 1 ? <MajetokHistoriaGraf body={body} nazov="Hodnota" vyska={200} sirkaPopisu={56} /> : <p className="prazdne">Krivka sa začne kresliť, keď bude uložený aspoň druhý deň.</p>}
            <p className="popis">Hodnota sa ukladá raz denne{inv.historia[0] ? ` od ${datumKratko(inv.historia[0].datum)}` : '.'} Zmenu spôsobujú aj vklady a výbery.</p>
          </Karta>
          <Karta titulok="Obchody za 30 dní">
            {!inv.obchody.length && <p className="prazdne">Za posledných 30 dní tu nie je žiadny obchod.</p>}
            {inv.obchody.map((o, i) => (
              <div key={i} className="riadok"><span>{OBCHODY[o.typ] || 'Pohyb'}: {o.nazov}<small>{datumKratko(o.datum)}{o.kusy > 0 && `, ${kusy(o.kusy)}`}</small></span><b>{kc(o.suma, o.mena)}</b></div>
            ))}
            {inv.obchody.length > 0 && <p className="popis">Obchody sa nepočítajú do príjmov ani výdavkov.</p>}
          </Karta>
        </div>
      </div>
    </div>
  );
}
