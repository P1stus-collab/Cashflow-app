import { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID } from './config';
import { saveToken } from './auth';

export default function Login({ onLogin, sprava }) {
  const btn = useRef(null);
  const [chyba, setChyba] = useState(null);

  useEffect(() => {
    let zrusene = false;
    let pokusy = 0;
    function init() {
      if (zrusene) return;
      const g = window.google?.accounts?.id;
      if (!g) {
        if (++pokusy > 50) setChyba('Nepodarilo sa načítať prihlásenie Google. Skontroluj internet alebo blokovanie reklám.');
        else setTimeout(init, 200);
        return;
      }
      g.initialize({
        client_id: GOOGLE_CLIENT_ID,
        auto_select: true,
        callback: (resp) => onLogin(saveToken(resp.credential)),
      });
      g.renderButton(btn.current, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', locale: 'sk', width: 280 });
      g.prompt();
    }
    init();
    return () => { zrusene = true; };
  }, [onLogin]);

  return (
    <div className="login">
      <div className="login-karta">
        <img src="/icon-192.png" alt="" width="64" height="64" />
        <h1>Cashflow</h1>
        <p>Prehľad príjmov, výdavkov a prognóza. Bločky stačí odfotiť.</p>
        {sprava && <p className="upozornenie">{sprava}</p>}
        <div ref={btn} className="google-btn" />
        {chyba && <p className="chyba">{chyba}</p>}
        <a className="demo-link" href="/?demo">Vyskúšať bez prihlásenia (ukážka)</a>
      </div>
    </div>
  );
}
