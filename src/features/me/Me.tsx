// Blueprint DNA: the member's own record. Six modules of a guided journey, each read from what the
// member holds, then their branch of the Resource Tree and who may see each part of it.
import { useEffect, useState } from 'react';
import { Ground } from '../../identity/Ground.tsx';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { useView } from '../../show/live.ts';
import { LiveBar } from '../studio/LiveBar.tsx';
import { Under } from '../trace/Under.tsx';
import { ModulePanel } from './ModulePanel.tsx';
import { MODULES, type ModuleId } from './modules.ts';
import { Privacy } from './Privacy.tsx';
import { Tree } from './Tree.tsx';
import '../../identity/identity.css';
import './me.css';

const RING = 2 * Math.PI * 26;

export default function Me() {
  useEffect(() => {
    document.title = 'Blueprint DNA · CACOON';
  }, []);
  const view = useView();
  const [chosen, setChosen] = useState<ModuleId | null>(null);
  // Until the member chooses, the first module with something left to do is open.
  const open = chosen ?? view?.me.modules.find((m) => m.progress < 1)?.id ?? 'summary';

  return (
    <div className="cc cc-day me">
      <Ground soft />
      <TopBar tone="day" current="me" />
      <LiveBar tone="day" />
      <main className="me-page" id="main-content">
        <OnPhoto className="me-head">
          <h1>Blueprint DNA</h1>
          <p className="me-lede">Discover who you are in the new economy.</p>
          <p>
            A guided journey of six modules. Blue, your sovereign AI, reads what you answer here and mints a
            DDAT from it: a record that is yours, shared only as far as you choose.
          </p>
          <ul className="me-meta" aria-live="polite">
            {view ? (
              <>
                <li>
                  {view.member.role} in the {view.pod.name}
                </li>
                <li>
                  Day {view.cycle.day} of {view.cycle.length}
                </li>
                <li>{view.me.tokens} DDATs you own</li>
              </>
            ) : (
              <li>Opening your perspective</li>
            )}
          </ul>
          <p>
            <Under subject="me" about="your agent" />
          </p>
        </OnPhoto>

        <section className="me-journey cc-glass-day" aria-labelledby="me-journey-title" aria-busy={!view}>
          <h2 id="me-journey-title" className="cc-sr">
            Your journey
          </h2>
          <ul className="me-modules">
            {(view?.me.modules ?? []).map((module) => {
              const percent = Math.round(module.progress * 100);
              return (
                <li key={module.id}>
                  <button
                    type="button"
                    className="me-module"
                    aria-expanded={open === module.id}
                    aria-controls="me-panel"
                    onClick={() => setChosen(module.id)}
                  >
                    <svg viewBox="0 0 60 60" role="img" aria-label={`${percent} percent done`}>
                      <circle cx="30" cy="30" r="26" />
                      <circle
                        cx="30"
                        cy="30"
                        r="26"
                        className="is-done"
                        strokeDasharray={`${module.progress * RING} ${RING}`}
                      />
                      <text x="30" y="34.5">
                        {percent}%
                      </text>
                    </svg>
                    <span className="me-module-title">{MODULES[module.id].title}</span>
                    <span className="me-module-line">{MODULES[module.id].line}</span>
                    <span className="me-module-foot">
                      {module.id !== 'pod' && (
                        <span>
                          DDATs generated: <b>{module.ddats}</b>
                        </span>
                      )}
                      <span>{module.status}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {view && (
            <div className="me-panel" id="me-panel" role="region" aria-labelledby="me-panel-title">
              <h3 id="me-panel-title">{MODULES[open].title}</h3>
              <ModulePanel key={open} id={open} view={view} />
            </div>
          )}
        </section>

        {view && (
          <div className="me-lower">
            <Tree me={view.me} />
            <Privacy privacy={view.me.privacy} />
          </div>
        )}
      </main>
    </div>
  );
}
