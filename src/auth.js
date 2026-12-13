// Prihlasenie: Google ID token (JWT) plati len 1 hodinu. Pri prvom volani ho n8n overi
// a vrati vlastny "session" token appky na 90 dni, ktory sa pri kazdom volani obnovi.
// Takze kto appku aspon raz za 90 dni otvori, ostane prihlaseny.
const KEY = 'cashflow.token';
const DATA_KEY = 'cashflow.data';

function decodeJwt(jwt) {
  const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function citaj() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
function zapis(t) {
  try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* sukromny rezim */ }
}

export function saveToken(raw) {
  const p = decodeJwt(raw);
  const stary = citaj();
  const t = { raw, email: p.email, name: p.given_name || p.name, picture: p.picture, exp: p.exp };
  // ak sa prihlasuje ten isty clovek, starsiu session nechame (n8n aj tak vrati novu)
  if (stary?.session && stary.email === p.email) Object.assign(t, { session: stary.session, sessionExp: stary.sessionExp });
  zapis(t);
  return t;
}

// n8n poslalo novu (obnovenu) session – ulozime ju k prihlasenemu pouzivatelovi
export function saveSession(session) {
  const t = citaj();
  if (!t || !session?.token) return;
  zapis({ ...t, session: session.token, sessionExp: session.exp });
}

const platny = (exp) => Number(exp) * 1000 > Date.now() + 30_000;

// Prihlaseny pouzivatel, ak ma platny Google token alebo platnu session. Inak null.
export function getToken() {
  const t = citaj();
  if (!t) return null;
  const google = platny(t.exp);
  const session = t.session && platny(t.sessionExp);
  if (!google && !session) return null;
  return { ...t, raw: google ? t.raw : null, session: session ? t.session : null };
}

export function clearToken() {
  try { localStorage.removeItem(KEY); } catch {}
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
