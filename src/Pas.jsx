import { kc } from './format';

// Tmavy pas navrchu obrazovky: hlavna sprava obrazovky a pruhy v spolocnej mierke.
export default function Pas({ popis, children }) {
  return <section className="pas" aria-label={popis}>{children}</section>;
}

// plna cast uz prebehla, srafovana este caka
export function Bilancia({ nazov, hotove, caka = 0, max, druh, slovo }) {
  const sirka = (n) => `${max > 0 ? Math.min(100, (n / max) * 100) : 0}%`;
  return (
    <div className={`bilancia ${druh}`}>
      <span>{nazov}</span>
      <div aria-hidden="true"><i style={{ width: sirka(hotove) }} /><i className="caka" style={{ width: sirka(caka) }} /></div>
      <b>{kc(hotove + caka)}</b>
      <small>{slovo && hotove > 0 ? `${slovo} ${kc(hotove)}` : ''}</small>
    </div>
  );
}
