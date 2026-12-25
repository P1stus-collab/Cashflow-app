import { useCallback, useEffect, useState } from 'react';
import { getToken, logout, ulozeneData, ulozData } from './auth';
import { DEMO, nacitajPrehlad } from './api';
import Login from './Login';
import Prehlad from './Prehlad';
import Pridat from './Pridat';
import Grafy from './Grafy';
import Platby from './Platby';
import Kategorie from './Kategorie';
import Ciele from './Ciele';
import Asistent from './Asistent';
import { IconPrehlad, IconPrognoza, IconPridat, IconPlatby, IconKategorie, IconCiele, IconChat, IconRefresh } from './icons';

const TABY = [
  { id: 'prehlad', nazov: 'Prehľad', Icon: IconPrehlad },
  { id: 'kategorie', nazov: 'Kategórie', Icon: IconKategorie },
  { id: 'ciele', nazov: 'Ciele', Icon: IconCiele },
  { id: 'grafy', nazov: 'Grafy', Icon: IconPrognoza },
  { id: 'pridat', nazov: 'Pridať', Icon: IconPridat },
  { id: 'platby', nazov: 'Platby', Icon: IconPlatby },
  // na mobile nie je v spodnom menu (je tam už 6 položiek) – otvára sa tlačidlom v hornej lište
  { id: 'asistent', nazov: 'Asistent', Icon: IconChat, len: 'pc' },
];

function tabZAdresy() {
  const t = location.hash.slice(1);
  if (t === 'prognoza' || t === 'investicie' || t === 'kalendar') return t; // pohlady v zalozkach Grafy a Platby
  return TABY.some((x) => x.id === t) ? t : 'prehlad';
}

function kedy(cas) {
  const d = new Date(cas);
  const dnes = new Date().toDateString() === d.toDateString();
  return dnes ? `dnes o ${d.toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' })}`
    : d.toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [user, setUser] = useState(() => (DEMO ? { name: 'Demo', email: 'ukážka' } : getToken()));
  const [tab, setTabState] = useState(tabZAdresy);
  // posledne ulozene data ukazeme hned, cerstve sa donacitaju na pozadi
  const [ulozene, setUlozene] = useState(() => (DEMO || !user ? null : ulozeneData(user.email)));
  const [data, setData] = useState(() => ulozene?.data ?? null);
  const [chyba, setChyba] = useState(null);
  const [nacitava, setNacitava] = useState(false);
  const [loginSprava, setLoginSprava] = useState(null);

  const setTab = (t) => { location.hash = t; setTabState(t); window.scrollTo(0, 0); };
  useEffect(() => {
    const f = () => setTabState(tabZAdresy());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  const odhlasit = useCallback((sprava) => {
    logout();
    setUser(null);
    setData(null);
    setUlozene(null);
    setLoginSprava(typeof sprava === 'string' ? sprava : null);
  }, []);

  const nacitaj = useCallback(async () => {
    setNacitava(true);
    setChyba(null);
    try {
      const d = await nacitajPrehlad();
      setData(d);
      if (!DEMO && user?.email) { ulozData(user.email, d); setUlozene({ cas: Date.now() }); }
    } catch (err) {
      if (err.name === 'AuthError') odhlasit('Prihlásenie vypršalo, prihlás sa prosím znova.');
      else setChyba(err.message);
    } finally {
      setNacitava(false);
    }
  }, [odhlasit, user?.email]);

  useEffect(() => { if (user) nacitaj(); }, [user, nacitaj]);

  const poZapise = useCallback((err) => {
    if (err?.name === 'AuthError') return odhlasit('Prihlásenie vypršalo, prihlás sa prosím znova.');
    nacitaj();
  }, [nacitaj, odhlasit]);

  const tabMenu = tab === 'prognoza' || tab === 'investicie' ? 'grafy' : tab === 'kalendar' ? 'platby' : tab;

  if (!user) return <Login onLogin={(u) => { setLoginSprava(null); const z = ulozeneData(u.email); setUlozene(z); setData(z?.data ?? null); setUser(u); }} sprava={loginSprava} />;

  return (
    <div className="appka">
      <nav className="bocne-menu" aria-label="Hlavné menu">
        <div className="logo">cashflow</div>
        {TABY.map(({ id, nazov, Icon }) => (
          <a key={id} href={`#${id}`} className={tabMenu === id ? 'aktivny' : ''} aria-current={tabMenu === id ? 'page' : undefined}
            onClick={(e) => { e.preventDefault(); setTab(id); }}><Icon />{nazov}</a>
        ))}
        <div className="pouzivatel">
          <span>{user.name}</span>
          <small>{user.email}</small>
          {!DEMO && <button className="link svetly" onClick={() => odhlasit()}>Odhlásiť sa</button>}
          {DEMO && <a className="link svetly" href="/">Ukončiť ukážku</a>}
        </div>
      </nav>

      <main className="hlavny">
        <header className="horna-lista">
          <div>
            <span className="datum">{new Date().toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <strong>{TABY.find((t) => t.id === tabMenu).nazov}</strong>
          </div>
          <div className="horna-akcie">
            {DEMO && <span className="stitok">Ukážka</span>}
            <button className="ikona" onClick={nacitaj} disabled={nacitava} aria-label="Obnoviť dáta" title="Obnoviť dáta">
              <span className={nacitava ? 'tocit' : ''}><IconRefresh /></span>
            </button>
            {tab !== 'asistent' && (
              <button className="ikona" onClick={() => setTab('asistent')} aria-label="Asistent – opýtaj sa na financie" title="Asistent – opýtaj sa na financie"><IconChat /></button>
            )}
            {tab !== 'pridat' && <button className="primarne male" onClick={() => setTab('pridat')}>+ Pridať</button>}
          </div>
        </header>

        {chyba && (
          <div className="chyba-banner" role="alert">
            <span>{chyba}{data && ulozene && <> Zobrazujem uložené dáta ({kedy(ulozene.cas)}).</>}</span>
            <button className="maly" onClick={nacitaj}>Skúsiť znova</button>
          </div>
        )}

        {tab === 'pridat' ? (
          <Pridat data={data} onZapisane={poZapise} />
        ) : tab === 'asistent' ? (
          <Asistent onAuthError={poZapise} onZapisane={poZapise} />
        ) : !data ? (
          <div className="obsah"><div className="nacitavanie">{nacitava ? 'Načítavam dáta z tvojho hárku…' : 'Dáta sa nepodarilo načítať.'}</div></div>
        ) : tab === 'prehlad' ? (
          <Prehlad data={data} onTab={setTab} onZapisane={poZapise} />
        ) : tab === 'kategorie' ? (
          <Kategorie data={data} onZapisane={poZapise} />
        ) : tab === 'ciele' ? (
          <Ciele data={data} onZapisane={poZapise} />
        ) : tabMenu === 'grafy' ? (
          <Grafy data={data} pohlad={tab} onTab={setTab} />
        ) : (
          <Platby data={data} kalendar={tab === 'kalendar'} onTab={setTab} onZapisane={poZapise} />
        )}
      </main>

      <nav className="spodne-menu" aria-label="Spodné menu">
        {TABY.filter((t) => t.len !== 'pc').map(({ id, nazov, Icon }) => (
          <a key={id} href={`#${id}`} className={tabMenu === id ? 'aktivny' : ''} aria-current={tabMenu === id ? 'page' : undefined}
            onClick={(e) => { e.preventDefault(); setTab(id); }}><Icon />{nazov}</a>
        ))}
      </nav>
    </div>
  );
}
