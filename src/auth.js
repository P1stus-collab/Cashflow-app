// Google prihlasenie: drzime ID token (JWT) od Googlu, n8n ho overi pri kazdom volani.
const KEY = 'cashflow.token';

function decodeJwt(jwt) {
  const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(part), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

export function saveToken(raw) {
  const p = decodeJwt(raw);
  const t = { raw, email: p.email, name: p.given_name || p.name, picture: p.picture, exp: p.exp };
  localStorage.setItem(KEY, JSON.stringify(t));
  return t;
}

export function getToken() {
  try {
    const t = JSON.parse(localStorage.getItem(KEY));
    if (t && t.exp * 1000 > Date.now() + 30_000) return t;
  } catch {}
  return null;
}

export function clearToken() {
  localStorage.removeItem(KEY);
}

export function logout() {
  clearToken();
  window.google?.accounts.id.disableAutoSelect();
}
