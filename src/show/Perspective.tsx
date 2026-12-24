// The member's own side of the network: who they are as an agent, which shared spaces they are
// in, and their Blueprint DNA role, which they can change here.
import { useEffect, useRef } from 'react';
import { SOCIAL_DNA, shortDid } from '../features/adam/agent.ts';
import { ROLES, ROLE_IDS } from '../features/blueprint/roles.ts';
import { Glyph } from '../ui/glyphs.tsx';
import { startOver, take, type View } from './live.ts';
import './perspective.css';

export function Perspective({ view, onClose }: { view: View; onClose: () => void }) {
  const me = view.member;
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape already closes a modal dialog; this only adds closing on a backdrop click
    <dialog
      ref={dialog}
      className="bv-dialog"
      aria-labelledby="perspective-title"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
    >
      <div className="bv-dialog-body">
        <div className="pv-head">
          <div>
            <p className="bv-eyebrow">Your perspective</p>
            <h2 id="perspective-title">Blueprint DNA</h2>
          </div>
          <button className="bv-icon-btn" onClick={() => dialog.current?.close()} aria-label="Close">
            <Glyph name="close" size={20} />
          </button>
        </div>

        <div className="pv-roles" role="radiogroup" aria-label="Your role">
          {ROLE_IDS.map((id) => (
            <button
              key={id}
              role="radio"
              aria-checked={me.role === id}
              className="pv-role"
              onClick={() => void take({ type: 'set-archetype', archetype: id })}
            >
              <Glyph name={id} size={22} />
              {id}
            </button>
          ))}
        </div>
        <p className="pv-line">{ROLES[me.role].line}</p>

        <dl className="pv-facts">
          <div>
            <dt>Agent</dt>
            <dd>
              <code>{shortDid(me.did)}</code>
              <span>
                Key held on {me.devices === 1 ? 'one device' : `${me.devices} devices`}
                {view.signed ? '' : ', unsigned in this browser'}
              </span>
            </dd>
          </div>
          <div>
            <dt>Perspective</dt>
            <dd>
              <b className="bv-num">{me.links.toLocaleString('en-US')}</b>
              <span>links, kept on your devices</span>
            </dd>
          </div>
          <div>
            <dt>Social DNA</dt>
            <dd>
              <b>{SOCIAL_DNA.name}</b>
              <span>{SOCIAL_DNA.signals.join(' · ')}</span>
            </dd>
          </div>
        </dl>

        <ul className="pv-hoods" aria-label="Neighbourhoods you are in">
          {view.spaces.map((n) => (
            <li key={n.id}>
              <span className="pv-sync" />
              <b>{n.name}</b>
              <span>{n.scale}</span>
              <span className="bv-num">
                {n.peers}/{n.of}
              </span>
            </li>
          ))}
        </ul>

        <div className="pv-foot">
          <button className="bv-btn is-quiet" onClick={startOver}>
            Start over
          </button>
          <button className="bv-btn is-primary" onClick={() => dialog.current?.close()}>
            Done
          </button>
        </div>
      </div>
    </dialog>
  );
}
