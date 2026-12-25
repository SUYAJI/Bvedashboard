// One offer or request as a photograph with its price on it, and the way to take it up. Hours can
// be taken a few at a time.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { take } from '../../show/live.ts';
import { Hours } from '../../ui/Hours.tsx';
import { Under } from '../trace/Under.tsx';
import { photoFor } from './photos.ts';
import { priceOf, settledOf, verbOf, type Post } from './price.ts';
import './post-card.css';

interface PostCardProps {
  post: Post & { others?: number };
  /** Says whose it is, where the page does not already. */
  named?: boolean;
}

export function PostCard({ post, named = false }: PostCardProps) {
  const [hours, setHours] = useState(1);
  const { figure, words } = priceOf(post);
  const taking = post.hours ? Math.min(hours, post.hours) : null;
  const credits = taking && post.each ? taking * post.each : 0;

  return (
    <article className={`pc-post is-${post.kind}`}>
      <div className="pc-photo">
        <img src={photoFor(post.about)} alt="" loading="lazy" />
        <p className="pc-price">
          <b>{figure}</b> {words}
        </p>
        <Under subject={post.trace} about={post.title} compact />
      </div>
      <div className="pc-words">
        <h3>{post.title}</h3>
        {post.detail && <p>{post.detail}</p>}
        <p className="pc-by cc-parts">
          {named && (
            <>
              <span>
                <Link to={`/people/${post.who.id}`}>{post.who.first}</Link>
                {post.others ? ` and ${post.others} more` : ''}
              </span>
              <span>{post.hood}</span>
            </>
          )}
          <span>{post.amount}</span>
        </p>
      </div>
      <div className="pc-do">
        {post.state === 'mine' ? (
          <span className="pc-yours">
            <Icon name="check" size={18} /> {settledOf(post)}
          </span>
        ) : post.answer ? (
          <>
            {post.hours && post.hours > 1 && (
              <Hours value={taking!} most={post.hours} onChange={setHours} about={post.title} />
            )}
            <button
              className="cc-pill is-voice"
              onClick={() => void take(taking ? { ...post.answer!, hours: taking } : post.answer!)}
            >
              {verbOf(post)}
              {credits > 0 && ` · ${post.kind === 'need' ? '+' : ''}${credits}`}
              <span className="cc-sr">: {post.title}</span>
            </button>
          </>
        ) : (
          <p className="pc-blocked">{post.blocked}</p>
        )}
      </div>
    </article>
  );
}
