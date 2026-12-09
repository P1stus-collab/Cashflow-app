export const MESIACE = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august', 'september', 'október', 'november', 'december'];
export const MESIACE_SKR = ['jan', 'feb', 'mar', 'apr', 'máj', 'jún', 'júl', 'aug', 'sep', 'okt', 'nov', 'dec'];

const ZNAKY = { CZK: 'Kč', EUR: '€', USD: '$', GBP: '£', PLN: 'zł', HUF: 'Ft', CHF: 'CHF' };
export const znakMeny = (mena = 'CZK') => ZNAKY[mena] || mena;

export function kc(n, mena = 'CZK') {
  const v = Number(n) || 0;
  // cudzie meny s centami (40,50 €), koruny zaokrúhlené
  const s = mena === 'CZK' || mena === 'HUF' ? Math.round(v).toLocaleString('sk-SK')
    : v.toLocaleString('sk-SK', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return `${s} ${znakMeny(mena)}`;
}

export const jeCudziaMena = (p) => !!(p && p.mena && p.mena !== 'CZK' && p.sumaPovodna);
// „ · 40 €“ pri platbe v cudzej mene (suma v appke je vždy prepočítaná na Kč)
export const povodnaSuma = (p) => (jeCudziaMena(p) ? ` · ${kc(p.sumaPovodna, p.mena)}` : '');

export function kcZnamienko(n) {
  const v = Math.round(Number(n) || 0);
  return (v > 0 ? '+ ' : v < 0 ? '− ' : '') + kc(Math.abs(v));
}

export function parseIso(s) {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function datumKratko(s) {
  const d = parseIso(s);
  return d ? `${d.getDate()}. ${d.getMonth() + 1}.` : '';
}

export function dniDo(s) {
  const d = parseIso(s);
  if (!d) return null;
  const dnes = new Date();
  dnes.setHours(0, 0, 0, 0);
  return Math.round((d - dnes) / 86400000);
}

export function kedy(s) {
  const n = dniDo(s);
  if (n == null) return '';
  if (n === 0) return 'dnes';
  if (n === 1) return 'zajtra';
  if (n === -1) return 'včera';
  if (n < 0) return `pred ${-n} dňami`;
  if (n < 5) return `o ${n} dni`;
  return `o ${n} dní`;
}
