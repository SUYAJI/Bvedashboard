// The frame the older areas of the show sit in: the rail and the routed area. Areas are separate chunks and load when they are opened.
import { useSyncExternalStore } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LAYERS } from '../features/adam/agent.ts';
import { Orb } from '../features/orb/Orb.tsx';
import { sound } from '../lib/sound.ts';
import { Glyph } from '../ui/glyphs.tsx';
import './show.css';

const NAV = [
  { to: '/', label: 'Home', glyph: 'home', end: true, live: false },
  { to: '/studio', label: 'Studio', glyph: 'episode', end: false, live: true },
  { to: '/academy', label: 'Academy', glyph: 'learn', end: false, live: false },
  { to: '/how', label: 'How', glyph: 'inside', end: false, live: false },
];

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
      aria-label="Interface sounds"
      title={on ? 'Interface sounds are on' : 'Interface sounds are off'}
    >
      <Glyph name={on ? 'sound' : 'mute'} size={20} />
    </button>
  );
}

export function Show() {
  return (
    <div className="bv">
      <nav className="bv-rail" aria-label="Blue Voice">
        <NavLink to="/blue" className="bv-mark">
          <Orb label="" />
          Blue
        </NavLink>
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
