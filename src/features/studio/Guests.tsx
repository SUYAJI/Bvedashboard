// The network of someone in the studio: what they hold, who they are tied to, and how the member
// is connected to them. It opens over the episode from their name.
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { take, type View } from '../../show/live.ts';
import { initials } from '../../show/people.ts';
import { Under } from '../trace/Under.tsx';
import './guests.css';

type Guest = View['guests'][number];

const listed = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;
const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function GuestPanel({ guest, onClose }: { guest: Guest | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (guest && !el.open) el.showModal();
    if (!guest && el.open) el.close();
  }, [guest]);

  return (
    <dialog ref={dialog} className="cc gp" onClose={onClose} aria-labelledby="gp-title">
      {guest && (
        <div className="gp-sheet">
          <header>
            <span className="cc-face" aria-hidden="true" style={{ ['--hue' as string]: guest.hue }}>
              {initials(guest.name)}
            </span>
            <div>
              <p className="gp-kind">In the studio tonight</p>
              <h2 id="gp-title">{guest.name}</h2>
              <p>
                {guest.role} · {guest.pod} pod
              </p>
            </div>
            <button className="gp-close" onClick={() => dialog.current?.close()} aria-label="Close">
              <Icon name="close" />
            </button>
          </header>

          <section aria-labelledby="gp-you">
            <h3 id="gp-you">How you are connected</h3>
            {guest.path.length > 1 ? (
              <ol className="gp-path">
                {guest.path.map((step, i) => (
                  <li key={`${step}-${i}`}>{step}</li>
                ))}
              </ol>
            ) : (
              <p>Nobody joins you to {guest.first} yet.</p>
            )}
            <p className="gp-note">
              {guest.samePod
                ? guest.met
                  ? `${guest.first} is in your pod, and you have said hello.`
                  : `${guest.first} is in your pod.`
                : `${guest.path.length - 2} ${guest.path.length - 2 === 1 ? 'person stands' : 'people stand'} between you. A question you send round the cohort can travel this way.`}
            </p>
            <div className="gp-actions">
              {guest.samePod && !guest.met && (
                <button
                  type="button"
                  className="cc-pill is-voice"
                  onClick={() => void take({ type: 'meet', personId: guest.id })}
                >
                  Say hello
                </button>
              )}
              <Link className="cc-pill" to="/blue?ask=people">
                Ask Blue who to meet
              </Link>
              <Under subject={`vouch:${guest.id}`} about={`who vouches for ${guest.first}`} />
            </div>
          </section>

          <section aria-labelledby="gp-holds">
            <h3 id="gp-holds">What {guest.first} holds</h3>
            <p>
              {sentence(listed(guest.holds.map((skill) => skill.replaceAll('-', ' '))))}.
              {guest.places.length > 0 && ` Has put hours into ${listed(guest.places)}.`}
            </p>
          </section>

          <section aria-labelledby="gp-network">
            <h3 id="gp-network">
              {guest.first}’s network <span>{guest.network.size} people</span>
            </h3>
            <ul className="gp-people">
              {guest.network.people.map((person) => (
                <li key={person.id}>
                  <span
                    className="cc-face is-small"
                    aria-hidden="true"
                    style={{ ['--hue' as string]: person.hue }}
                  >
                    {initials(person.name)}
                  </span>
                  <p>
                    <b>{person.name}</b>
                    <span>{sentence(person.tie)}</span>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </dialog>
  );
}
