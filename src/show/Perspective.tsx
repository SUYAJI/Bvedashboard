// The member's own side of the network: who they are as an agent, which shared spaces they are
// in, and their Blueprint DNA role, which they can change here.
import { useEffect, useRef } from 'react';
import { AGENT, NEIGHBOURHOODS, SOCIAL_DNA, shortDid } from '../features/adam/agent.ts';
import { ROLES, ROLE_IDS } from '../features/blueprint/roles.ts';
import { Glyph } from '../ui/glyphs.tsx';
import { resetMember, setRole, useMember } from './member.ts';
import './perspective.css';

export function Perspective({ onClose }: { onClose: () => void }) {
  const me = useMember();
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
              onClick={() => setRole(id)}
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
              <code>{shortDid()}</code>
              <span>Key held on {AGENT.devices} devices</span>
            </dd>
          </div>
          <div>
            <dt>Perspective</dt>
            <dd>
              <b className="bv-num">{(AGENT.baseLinks + me.links).toLocaleString('en-US')}</b>
              <span>links, kept on your devices</span>
            </dd>
          </div>
          <div>
            <dt>Social DNA</dt>
            <dd>
              <b>
                {SOCIAL_DNA.name} v{SOCIAL_DNA.version}
              </b>
              <span>{SOCIAL_DNA.signals.join(' · ')}</span>
            </dd>
          </div>
        </dl>

        <ul className="pv-hoods" aria-label="Neighbourhoods you are in">
          {NEIGHBOURHOODS.map((n) => (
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
          <button className="bv-btn is-quiet" onClick={resetMember}>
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
