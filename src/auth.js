// Prihlasenie: Google ID token (JWT) plati len 1 hodinu. Pri prvom volani ho n8n overi
// a vrati vlastny "session" token appky na 90 dni, ktory sa pri kazdom volani obnovi.
// Takze kto appku aspon raz za 90 dni otvori, ostane prihlaseny.
// Session je v samostatnom kluci: staršia verzia appky (napr. stará karta v Chrome, ktorú
// mobil len "uspal") pri vyprsani Google tokenu maze 'cashflow.token' – session tym neprisla.
const KEY = 'cashflow.token';
const SESSION_KEY = 'cashflow.session';
const DATA_KEY = 'cashflow.data';

function decodeJwt(jwt) {
  const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function citaj(k) {
  try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
}
function zapis(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sukromny rezim */ }
}

export function saveToken(raw) {
  const p = decodeJwt(raw);
  const t = { raw, email: p.email, name: p.given_name || p.name, picture: p.picture, exp: p.exp };
  zapis(KEY, t);
  // session ineho cloveka zahodime
  const s = citaj(SESSION_KEY);
  if (s && s.email !== p.email) try { localStorage.removeItem(SESSION_KEY); } catch {}
  return getToken() || t;
}

// n8n poslalo novu (obnovenu) session – ulozime ju aj s menom, aby stacila sama
export function saveSession(session) {
  if (!session?.token) return;
  const t = getToken();
  if (!t) return;
  zapis(SESSION_KEY, { token: session.token, exp: session.exp, email: t.email, name: t.name, picture: t.picture });
}

const platny = (exp) => Number(exp) * 1000 > Date.now() + 30_000;

// Prihlaseny pouzivatel, ak ma platny Google token alebo platnu session. Inak null.
export function getToken() {
  const g = citaj(KEY);
  const s = citaj(SESSION_KEY);
  const google = g && platny(g.exp) ? g : null;
  const session = s && s.token && platny(s.exp) && (!google || google.email === s.email) ? s : null;
  // starsia verzia (PR #5) mala session priamo v 'cashflow.token'
  const stara = !session && g?.session && platny(g.sessionExp) && (!google || google.email === g.email)
    ? { token: g.session, exp: g.sessionExp, email: g.email, name: g.name, picture: g.picture } : null;
  const ses = session || stara;
  if (stara) zapis(SESSION_KEY, stara);
  if (!google && !ses) return null;
  const kto = google || ses;
  return { email: kto.email, name: kto.name, picture: kto.picture, raw: google ? google.raw : null, session: ses ? ses.token : null };
}

export function clearToken() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(SESSION_KEY); } catch {}
}

// ---- posledne nacitane data (aby appka hned nieco ukazala aj bez internetu) ----
export function ulozeneData(email) {
  try {
    const d = JSON.parse(localStorage.getItem(DATA_KEY));
    return d && d.email === email && d.data ? d : null;
  } catch { return null; }
}

export function ulozData(email, data) {
  try { localStorage.setItem(DATA_KEY, JSON.stringify({ email, cas: Date.now(), data })); } catch { /* plne / sukromny rezim */ }
}

export function zmazData() {
  try { localStorage.removeItem(DATA_KEY); } catch {}
}

export function logout() {
  clearToken();
  zmazData();
  window.google?.accounts.id.disableAutoSelect();
}
