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
  jedlo: <path d="M7 4v16M4.5 4v4.5a2.5 2.5 0 0 0 5 0V4M17 20v-7M17 13c-3 0-3-9 0-9z" />,
  auto: <path d="M4 16v-3.5l2-5.5h12l2 5.5V16zM4.5 12h15M7 16v2.5M17 16v2.5" />,
  palivo: <path d="M5 20V5h8v15M3.5 20h11M5 11h8M13 9h2.5v6.5a1.7 1.7 0 0 0 3.5 0V9l-2.5-3" />,
  zabava: <path d="M4 7h16v3.5a1.7 1.7 0 0 0 0 3.4V17H4v-3.1a1.7 1.7 0 0 0 0-3.4zM14 7v10" />,
  prijem: <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" />,
};
const tmavy = (hex) => { const n = parseInt(String(hex).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 150; };

// slova hladame v kategorii, nie v popise ("kino bar" je zabava podla kategorie)
const PODLA_KATEGORIE = [[/jedl|potravin|restaur/, 'jedlo'], [/tank|benzin|nafta|paliv/, 'palivo'], [/doprav|auto/, 'auto'], [/zabav|kultur/, 'zabava']];

export default function Znak({ p, farby, velkost = 36, podiel }) {
  const text = norm(p.popis), kat = norm(p.kategoria);
  const sluzba = SLUZBY.find(([v]) => v.test(text));
  const ikona = p.typ === 'prijem' ? 'prijem' : sluzba ? null : /byvan|najom/.test(`${kat} ${text}`) ? 'dom' : /splatk|uver|pozick/.test(`${kat} ${text}`) ? 'splatka' : PODLA_KATEGORIE.find(([v]) => v.test(kat))?.[1] ?? null;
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
