'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { splitPartyName } from '@/lib/fun';
import Gate from '@/components/Gate';
import Fireworks from '@/components/Fireworks';
import Countdown from '@/components/Countdown';
import Disc from '@/components/Disc';
import RsvpForm from '@/components/RsvpForm';
import Memories from '@/components/Memories';
import Songs from '@/components/Songs';
import Bets from '@/components/Bets';
import Rating from '@/components/Rating';
import Welcome from '@/components/Welcome';
import Intro from '@/components/Intro';
import { GuestList, Shame, Stats, Wall } from '@/components/Sections';

function formatDate(d) {
  try {
    const s = new Intl.DateTimeFormat('sl-SI', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Ljubljana' }).format(
      new Date(`${d}T12:00:00+01:00`)
    );
    return s.charAt(0).toUpperCase() + s.slice(1);
  } catch {
    return d;
  }
}

export default function Home() {
  const [state, setState] = useState(null);
  const [welcome, setWelcome] = useState(false);
  const endWelcome = useCallback(() => setWelcome(false), []);
  const [introDone, setIntroDone] = useState(null);
  useEffect(() => {
    try {
      setIntroDone(localStorage.getItem('zurka_intro') === '1');
    } catch {
      setIntroDone(false);
    }
  }, []);
  const finishIntro = useCallback(() => {
    try {
      localStorage.setItem('zurka_intro', '1');
    } catch {}
    setIntroDone(true);
  }, []);

  const load = useCallback(async () => {
    try {
      setState(await api('/api/state'));
    } catch {
      setState({ ready: false });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!state) return <main className="loading">🍾</main>;

  if (!state.ready)
    return (
      <main className="gate">
        <Fireworks />
        <div className="gate-box">
          <div className="big-emoji">🍾</div>
          <h1 className="title-main">Žurka se še pripravlja</h1>
          <p className="muted">Organizator ravno hladi šampanjec. Pridi nazaj malo kasneje.</p>
        </div>
      </main>
    );

  if (state.locked && introDone === null) return <main className="loading">🍾</main>;
  if (state.locked && !introDone) return <><Fireworks /><Intro onDone={finishIntro} /></>;

  if (state.locked) return <><Fireworks /><Gate party={state.party} onEnter={() => { setWelcome(true); load(); }} /></>;

  const { settings, guests } = state;
  const name = splitPartyName(settings.party_name);
  const maps = settings.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`
    : null;

  return (
    <>
      {welcome && <Welcome onDone={endWelcome} />}
      <Fireworks />
      <nav className="nav no-fw">
        <a href="#prijava">Prijava</a>
        <a href="#gostje">Gostje</a>
        <a href="#zid">Zid želja</a>
        <a href="#glasba">Top lista</a>
        <a href="#stave">Stave</a>
        <a href="#sramota">Sramotilna tabla</a>
        <a href="#statistika">Statistika</a>
        <a href="#spomini">Spominska knjiga</a>
        <a href="#ocena">Ocena</a>
        <a href="/tv">📺 TV</a>
      </nav>

      <header className="hero">
        <div className="sparkles" aria-hidden="true" />
        <div className="eyebrow">Silvestrovo 2026 → 2027</div>
        <h1 className="title-main">{name.main}</h1>
        {name.mid && <div className="title-kitsch">{name.mid}</div>}
        {name.sub && <div className="title-sub">{name.sub}</div>}
        <div className="slogan">Na silo na silo</div>
        <Countdown settings={settings} />
        <div className="info">
          <div className="info-item">
            <span>📅</span>
            <div>
              <b>{formatDate(settings.party_date)}</b>
              <small>Zadnji dan, da se obnašaš dostojno.</small>
            </div>
          </div>
          <div className="info-item">
            <span>🕗</span>
            <div>
              <b>od {settings.party_time} naprej</b>
              <small>Si perejt?</small>
            </div>
          </div>
          <div className="info-item">
            <span>📍</span>
            <div>
              <b>{settings.location_name}</b>
              <small>
                {maps ? (
                  <a href={maps} target="_blank" rel="noreferrer" className="no-fw">
                    {settings.address} ↗
                  </a>
                ) : (
                  'Naslov sledi.'
                )}
              </small>
            </div>
          </div>
        </div>
      </header>

      <main className="content">
        <section id="prijava" className="section split">
          <div>
            <h2>Kdo pride? <span className="emo">💿</span></h2>
            <p className="lead">Vsi povabljeni na eni plošči. Kdor pride, sveti. Kdor ne, je siv.</p>
            <Disc guests={guests} />
          </div>
          <div>
            <h2>Prijava <span className="emo">🥂</span></h2>
            <p className="lead">Izberi svoje ime, povej, ali prideš, in nam zaupaj svoje želje.</p>
            <RsvpForm guests={guests} onSaved={load} />
          </div>
        </section>

        <section id="gostje" className="section">
          <h2>Seznam gostov <span className="emo">📋</span></h2>
          <GuestList guests={guests} />
        </section>

        <section id="zid" className="section">
          <h2>Zid želja <span className="emo">✨</span></h2>
          <p className="lead">Želje za žurko in za leto 2027. Javno. Brez cenzure (skoraj).</p>
          <Wall guests={guests} />
        </section>

        <section id="glasba" className="section">
          <h2>Silvestrska top lista <span className="emo">🎶</span></h2>
          <p className="lead">Predlagaj pesmi in glasuj za najboljše. DJ dobi seznam, kar je na vrhu, se zavrti.</p>
          <Songs guests={guests} />
        </section>

        <section id="stave" className="section">
          <h2>Stave za večer <span className="emo">🎲</span></h2>
          <p className="lead">Kdo bo kaj ušpičil? Stavi zdaj, gazda po žurki razglasi uradne zmagovalce.</p>
          <Bets guests={guests} />
        </section>

        <section id="sramota" className="section">
          <h2>Sramotilna tabla <span className="emo">💀</span></h2>
          <p className="lead">Tukaj so tisti, ki so izbrali kavč. Izgovore smo jim izbrali sami.</p>
          <Shame guests={guests} />
        </section>

        <section id="statistika" className="section">
          <h2>Statistika žurke <span className="emo">📊</span></h2>
          <Stats guests={guests} />
        </section>

        <section id="spomini" className="section">
          <h2>Spominska knjiga <span className="emo">📸</span></h2>
          <p className="lead">Naloži slike z žurke. Na koncu si vsak lahko prenese vse naenkrat.</p>
          <Memories guests={guests} />
        </section>

        <section id="ocena" className="section">
          <h2>Ocena žurke <span className="emo">🍺</span></h2>
          <p className="lead">Od 1 do 5 piv. Bodi pošten. Gazda bere.</p>
          <Rating settings={settings} />
        </section>
      </main>

      <footer className="footer">
        <p>Organizator ne odgovarja za izgubljene čevlje, dostojanstvo in spomin na leto 2026.</p>
        <div className="signature">
          <div className="sig-name">Horvat Marsel</div>
          <div className="sig-role">Gazda spl. strani 2026</div>
          <div className="sig-joke">
            Pritožbe sprejemam 1. 1. 2027 med 14:00 in 14:05, če bom buden.
            <br />
            Podpisano z levo roko, ker držin v desni pivo. 🍺
          </div>
        </div>
        <a className="ad no-fw" href="https://visionone.si" target="_blank" rel="noreferrer">
          <span className="ad-tag">Reklama</span>
          <span className="ad-text">
            Rabiš tüdi ti tako noro spletno stran? 🚀
            <b>Izdelava: VisionOne · visionone.si</b>
          </span>
        </a>
        <a href="/admin" className="muted">admin</a>
      </footer>
    </>
  );
}
