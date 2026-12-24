// The frame every part of the show sits in: the rail, the boot sequence on a first visit of the
// session, and the routed area. Areas are separate chunks and load when they are opened.
import { useCallback, useState, useSyncExternalStore } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Boot } from '../features/boot/Boot.tsx';
import { LAYERS } from '../features/adam/agent.ts';
import { Orb } from '../features/orb/Orb.tsx';
import { sound } from '../lib/sound.ts';
import { Glyph } from '../ui/glyphs.tsx';
import './show.css';

const BOOTED = 'bluevoice.booted';

const NAV = [
  { to: '/', label: 'Home', glyph: 'home', end: true, live: false },
  { to: '/studio', label: 'Studio', glyph: 'episode', end: false, live: true },
  { to: '/sim', label: 'Simulator', glyph: 'simulator', end: false, live: false },
  { to: '/how', label: 'How', glyph: 'inside', end: false, live: false },
];

function hasBooted() {
  try {
    return sessionStorage.getItem(BOOTED) === '1';
  } catch {
    return false;
  }
}

function SoundSwitch() {
  const on = useSyncExternalStore(
    (l) => sound.subscribe(l),
    () => sound.on,
    () => sound.on,
  );
  return (
    <button
      className="bv-icon-btn"
      onClick={() => sound.set(!on)}
      aria-pressed={on}
      aria-label="Ambient sound"
      title={on ? 'Ambient sound is on' : 'Ambient sound is off'}
    >
      <Glyph name={on ? 'sound' : 'mute'} size={20} />
    </button>
  );
}

export function Show() {
  const [booted, setBooted] = useState(hasBooted);
  const finishBoot = useCallback(() => {
    try {
      sessionStorage.setItem(BOOTED, '1');
    } catch {
      /* storage unavailable: the boot plays again next load */
    }
    setBooted(true);
  }, []);

  if (!booted) {
    return (
      <div className="bv">
        <Boot onDone={finishBoot} />
      </div>
    );
  }

  return (
    <div className="bv">
      <nav className="bv-rail" aria-label="Blue Voice">
        <Link to="/" className="bv-mark" aria-label="Blue Voice, home">
          <Orb rendered={false} label="" />
        </Link>
        <div className="bv-nav">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <Glyph name={item.glyph} size={22} />
              {item.label}
              {item.live && (
                <span className="bv-dot">
                  <span className="bv-sr">live now</span>
                </span>
              )}
            </NavLink>
          ))}
        </div>
        <div className="bv-rail-foot">
          <div className="bv-lights" role="img" aria-label={`${LAYERS.join(', ')}: all connected`}>
            {LAYERS.map((layer) => (
              <i key={layer} />
            ))}
          </div>
          <SoundSwitch />
        </div>
      </nav>
      <main className="bv-main" id="main-content">
        <div className="bv-wrap">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
