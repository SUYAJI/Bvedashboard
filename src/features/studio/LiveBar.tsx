// Tonight's session as a slim bar that stays with the member on every screen: what is being said
// right now, a way to pause it, and the way back into the room.
import { Link } from 'react-router-dom';
import { useRole } from '../../show/live.ts';
import { PEOPLE } from '../../show/people.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { viewAt } from './broadcast.ts';
import { SHOW, SPEAKERS } from './episode.ts';
import { livePath } from '../learn/live.ts';
import { session, useSession } from './session.ts';

export function LiveBar({ tone }: { tone: 'day' | 'night' }) {
  const role = useRole();
  const { t, running, actions } = useSession();
  const view = viewAt(t, actions, role);
  const speaker = view.caption ? PEOPLE[SPEAKERS[view.caption.who].person].name.split(' ')[0] : null;

  return (
    <aside
      className={`cc-live ${tone === 'day' ? 'cc-glass-thin' : 'cc-glass'}`}
      aria-label="Tonight’s session"
    >
      {!view.ended && (
        <button
          className="cc-pill"
          onClick={running ? session.pause : session.resume}
          aria-label={running ? 'Pause the session' : 'Resume the session'}
        >
          <Glyph name={running ? 'pause' : 'play'} size={16} stroke={2} />
        </button>
      )}
      <p className="cc-live-now">
        <i className={view.ended || !running ? 'is-off' : ''} aria-hidden="true" />
        {view.ended ? 'Ended' : running ? 'Live' : 'Paused'}
        <span>· {view.viewers} watching</span>
      </p>
      <p className="cc-live-title">{SHOW.title.split(':')[0]}</p>
      <p className="cc-live-said">
        {speaker ? (
          <>
            <b>{speaker}</b>
            {view.caption!.text}
          </>
        ) : (
          SHOW.title
        )}
      </p>
      <Link className="cc-pill is-on" to={livePath}>
        {view.ended ? 'See the session' : 'Join'}
      </Link>
    </aside>
  );
}
