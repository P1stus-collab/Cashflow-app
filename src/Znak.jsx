// Okruhly znak platby: zname sluzby maju svoju farbu a pismeno, ostatne farbu kategorie alebo ikonu.
// Loga zamerne nestahujeme zo siete, aby sa nazvy platieb nedostali k tretej strane.
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SLUZBY = [
  [/spotify/, '#1ED760', '#0B1F12'], [/netflix/, '#B20710', '#fff'], [/youtube/, '#FF0033', '#fff'], [/google/, '#4285F4', '#fff'],
  [/icloud|apple/, '#1C1C1E', '#fff'], [/disney/, '#0B2A8A', '#fff'], [/\bhbo|\bmax\b/, '#4B1FA8', '#fff'], [/claude|anthropic/, '#C15F3C', '#fff'],
  [/openai|chatgpt/, '#0D8A6A', '#fff'], [/wedos/, '#F28C00', '#2B1800'], [/amazon|prime/, '#0F79AF', '#fff'], [/microsoft|office/, '#0067B8', '#fff'],
  [/lime/, '#00C83C', '#06210E'], [/o2\b/, '#0A3FA8', '#fff'], [/t-mobile|telekom/, '#E20074', '#fff'], [/vodafone/, '#D40000', '#fff'],
];
const IKONY = {
  dom: <path d="M4 11.5L12 5l8 6.5M6.5 10v9h11v-9" />,
  splatka: <path d="M4 9.5L12 5l8 4.5M5 19h14M7 10v6M12 10v6M17 10v6" />,
  prijem: <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />,
};
const tmavy = (hex) => { const n = parseInt(String(hex).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 150; };

export default function Znak({ p, farby, velkost = 36, podiel }) {
  const text = norm(p.popis), kat = norm(p.kategoria);
  const sluzba = SLUZBY.find(([v]) => v.test(text));
  const ikona = p.typ === 'prijem' ? 'prijem' : sluzba ? null : /byvan|najom/.test(`${kat} ${text}`) ? 'dom' : /splatk|uver|pozick/.test(`${kat} ${text}`) ? 'splatka' : null;
  const farba = p.typ === 'prijem' ? '#1D4ED8' : sluzba ? sluzba[1] : farby(p.kategoria);
  const popredie = p.typ === 'prijem' ? '#fff' : sluzba ? sluzba[2] : /^#[0-9a-f]{6}$/i.test(farba) && !tmavy(farba) ? '#14161A' : '#fff';
  const stav = p.hotovo ? ' hotovo' : p.meska ? ' meska' : '';
  const obvod = 2 * Math.PI * 22;
  return (
    <span className={`znak${stav}`} style={{ '--zv': `${velkost}px`, '--zf': farba, '--zp': popredie }} aria-hidden="true">
      {podiel != null && <svg className="znak-kruh" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" /><circle cx="24" cy="24" r="22" strokeDasharray={`${obvod * podiel} ${obvod}`} /></svg>}
      <span className="znak-telo">{ikona ? <svg viewBox="0 0 24 24">{IKONY[ikona]}</svg> : (String(p.popis).trim().match(/[\p{L}\d]/u)?.[0] || '•').toUpperCase()}</span>
      {p.hotovo && <svg className="znak-fajka" viewBox="0 0 12 12"><path d="M3 6.3l2.1 2.1L9 4" /></svg>}
    </span>
  );
}
