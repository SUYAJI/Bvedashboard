// The front door. One scene, three views of it: the opening, the guided run, and the hub.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useWorld } from '../sim/store.ts';
import { Scene } from './scene.ts';
import { sound } from './sound.ts';
import { setNight, useNight } from './data.ts';
import { Guided } from './Guided.tsx';
import { Hub } from './Hub.tsx';
import { SoundSwitch } from './parts.tsx';
import './night.css';

type Mode = 'open' | 'guide' | 'hub';

export function Night() {
  const world = useWorld();
  const night = useNight();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [mode, setMode] = useState<Mode>(() => (world.player || night.guide !== 'new' ? 'hub' : 'open'));

  useEffect(() => {
    if (!canvas.current) return;
    const s = new Scene(canvas.current);
    setScene(s);
    return () => {
      s.destroy();
      sound.hush();
    };
  }, []);

  useEffect(() => {
    if (mode === 'open') scene?.set({ stage: 'open' });
  }, [mode, scene]);

  useEffect(() => {
    document.title = 'Blue Voice';
  }, []);

  const begin = (next: Mode) => {
    sound.start();
    sound.chord(next === 'guide' ? [0, 2, 4] : [0, 4, 7]);
    if (next === 'hub') setNight((s) => ({ ...s, guide: s.guide === 'new' ? 'skipped' : s.guide }));
    setMode(next);
  };

  return (
    <div className="nv" id="main-content">
      <canvas ref={canvas} className="nv-canvas" aria-hidden="true" />
      <Link to="/" className="nv-mark" onClick={() => mode === 'guide' && setMode('hub')}>
        <b>
          <span className="nv-dot" />
          Blue Voice
        </b>
        <span className="nv-mono">
          {'// '}A cooperation network
          <br />
          Portland, Oregon. Simulated.
        </span>
      </Link>
      <SoundSwitch />

      {mode === 'open' && (
        <>
          <div className="nv-note nv-mono">
            {'////// '}Prototype
            <br />
            Neighbors trade what they have for what they need. Blue makes the introductions.
          </div>
          <div className="nv-open">
            <div className="nv-streaks" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="nv-open-in">
              <h1>Blue Voice</h1>
              <p className="nv-lede">
                A network where neighbors trade what they have for what they need, and an assistant called
                Blue makes the introductions.
              </p>
              <div className="nv-open-go">
                <button className="nv-btn is-main" onClick={() => begin('guide')}>
                  Guide me
                </button>
                <button className="nv-btn" onClick={() => begin('hub')}>
                  Let me explore
                </button>
              </div>
              <p className="nv-mono">About two minutes. Blue speaks, so sound helps.</p>
            </div>
          </div>
        </>
      )}

      {mode === 'guide' && scene && (
        <Guided
          scene={scene}
          onDone={() => {
            setNight((s) => ({ ...s, guide: 'done' }));
            sound.chord([0, 4, 7]);
            setMode('hub');
          }}
        />
      )}
      {mode === 'hub' && scene && <Hub scene={scene} onGuide={() => begin('guide')} />}
    </div>
  );
}
