import { getToken, clearToken, saveSession } from './auth';
import { demoPrehlad, demoZaznam } from './demo';

export const DEMO = new URLSearchParams(location.search).has('demo');

export class AuthError extends Error { name = 'AuthError'; }

async function call(path, body = {}) {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 600));
    return path === 'prehlad' ? { ok: true, data: demoPrehlad() } : demoZaznam(body);
  }
  const token = getToken();
  if (!token) throw new AuthError('Prihlásenie vypršalo.');
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...(token.raw ? { idToken: token.raw } : {}), ...(token.session ? { session: token.session } : {}), ...body }),
    });
  } catch {
    throw new Error('Nepodarilo sa spojiť so serverom. Skontroluj internet.');
  }
  let json = null;
  try { json = await res.json(); } catch {}
  if (res.status === 401) {
    clearToken();
    throw new AuthError(json?.text || 'Prihlásenie vypršalo.');
  }
  if (json?.session) saveSession(json.session);
  if (res.ok && !json) throw new Error('Server nevrátil odpoveď – v n8n sa spracovanie niekde zastavilo (pozri Executions). Záznam sa pravdepodobne neuložil.');
  if (!res.ok || !json) throw new Error(json?.text || `Server odpovedal chybou ${res.status}.`);
  return json;
}

export const nacitajPrehlad = () => call('prehlad').then((r) => r.data);
export const posliText = (text) => call('zaznam', { text });
export const upravUcet = (op, ucet) => call('zaznam', { akcia: 'ucet', op, ucet });
export const posliChat = (text, konverzacia) => call('zaznam', { akcia: 'chat', text, konverzacia });
export const zmazZaznam = (harok, riadky, popis, kontrolaKat) => call('zaznam', { akcia: 'zmazat', harok, riadky, popis, kontrolaKat });
export const upravZaznam = (harok, riadky, popis, zmeny, kontrolaKat) => call('zaznam', { akcia: 'upravit', harok, riadky, popis, zmeny, kontrolaKat });
// opakovane platby: op rozlisuje, co ma n8n s akciou "upravit" spravit
export const naplanujPlatby = (harok, popis, zmeny) => call('zaznam', { akcia: 'upravit', op: 'naplanovat', harok, popis, zmeny });
export const upravSeriu = (harok, riadky, popis, zmeny, kontrolaKat) => call('zaznam', { akcia: 'upravit', op: 'seria', harok, riadky, popis, zmeny, kontrolaKat });
export const upravKategoriu = (body) => call('zaznam', { akcia: 'kategoria', ...body });
export const upravCiel = (body) => call('zaznam', { akcia: 'ciel', ...body });
export const nastavRozpocet = (kategoria, suma) => call('zaznam', { akcia: 'rozpocet', kategoria, suma });
export const posliBlocek = (image, ucet) => call('zaznam', { image, mimeType: 'image/jpeg', ucet });

// Zmensi fotku pred odoslanim (rychlejsie odoslanie, Gemini aj tak nepotrebuje 12 Mpx)
export function zmensiFotku(file, max = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('Fotku sa nepodarilo načítať.'));
    img.src = url;
  });
}
