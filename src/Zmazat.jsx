import { useState } from 'react';
import { zmazZaznam } from './api';
import { kc } from './format';
import { IconKos } from './icons';

// Tlacidlo na zmazanie zaznamu z harku (s potvrdenim). p = polozka z prehladu (vydavok alebo prijem).
export default function ZmazatTlacidlo({ p, harok, onZmazane }) {
  const [stav, setStav] = useState(null);
  const riadky = p.riadky?.length ? p.riadky : [p.riadok].filter(Boolean);
  if (!riadky.length) return null;

  async function zmaz() {
    const viac = riadky.length > 1 ? `\n(${riadky.length} položiek bločku)` : '';
    if (!window.confirm(`Zmazať „${p.popis}“ – ${kc(p.suma)}?${viac}\n\nRiadok sa natrvalo odstráni z hárku.`)) return;
    setStav('maze');
    try {
      const r = await zmazZaznam(harok, riadky, p.popis, harok === 'prijmy' ? null : p.kategoria);
      setStav(null);
      onZmazane?.(r.text);
    } catch (err) {
      setStav(null);
      window.alert(err.message);
      if (err.name === 'AuthError') onZmazane?.(null, err);
    }
  }

  return (
    <button className="ikona maly-kos" onClick={zmaz} disabled={stav === 'maze'} aria-label={`Zmazať ${p.popis}`} title="Zmazať">
      {stav === 'maze' ? '…' : <IconKos />}
    </button>
  );
}
