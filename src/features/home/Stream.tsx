// What people around the member are offering, asking for and gathering for, newest first. The
// member can filter by kind and answer a post. New ones arrive as the days go by.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { take, useView, type View } from '../../show/live.ts';
import { initials } from '../../show/people.ts';
import { pageOf } from '../../ui/pageOf.ts';
import { Under } from '../trace/Under.tsx';
import './stream.css';

type Post = View['stream'][number];
type Kind = Post['kind'];

const SHOWN = 4;
const WORDS: Record<Kind, { label: string; plural: string; answer: string; answered: string }> = {
  offer: { label: 'Offer', plural: 'Offers', answer: 'I’m interested', answered: 'Agreed with you' },
  request: { label: 'Request', plural: 'Requests', answer: 'I can help', answered: 'You are helping' },
  event: { label: 'Event', plural: 'Events', answer: 'I’ll be there', answered: 'You are going' },
};
const KINDS = Object.keys(WORDS) as Kind[];

function Answer({ post }: { post: Post }) {
  const words = WORDS[post.kind];
  if (post.state === 'met') return <span className="hs-met">Met by {post.metBy}</span>;
  if (post.state === 'mine') return <span className="hs-met">{words.answered}</span>;
  if (!post.answer) return <span className="hs-met is-blocked">{post.blocked}</span>;
  const step = post.answer;
  return (
    <button className="cc-pill" onClick={() => void take(step)}>
      {words.answer}
    </button>
  );
}

/** The name leads to their page, where they have one. */
function Author({ who }: { who: Post['who'] }) {
  const page = pageOf(who.id);
  return page ? <Link to={page}>{who.first}</Link> : <b>{who.first}</b>;
}

export function Stream() {
  const view = useView();
  const [filter, setFilter] = useState<Kind | null>(null);
  const posts = (view?.stream ?? []).filter((post) => !filter || post.kind === filter).slice(0, SHOWN);

  return (
    <section className="hs cc-glass-day" aria-labelledby="hs-title">
      <header>
        <h2 id="hs-title">Around you</h2>
        <div className="hs-filter" role="group" aria-label="Show">
          <button className="cc-pill" aria-pressed={filter === null} onClick={() => setFilter(null)}>
            All
          </button>
          {KINDS.map((kind) => (
            <button
              key={kind}
              className="cc-pill"
              aria-pressed={filter === kind}
              onClick={() => setFilter(kind)}
            >
              {WORDS[kind].plural}
            </button>
          ))}
        </div>
      </header>
      <ul aria-live="polite" aria-busy={!view}>
        {!view &&
          Array.from({ length: SHOWN }, (_, i) => (
            <li key={i} aria-hidden="true">
              <span className="cc-face is-small" />
              <p>
                <span className="cc-wait is-line" />
              </p>
            </li>
          ))}
        {view && posts.length === 0 && <li className="hs-none">Nothing of this kind is open today.</li>}
        {posts.map((post) => (
          <li key={post.address}>
            <span
              className="cc-face is-small"
              aria-hidden="true"
              style={{ ['--hue' as string]: post.who.hue }}
            >
              {initials(post.who.name)}
            </span>
            <p>
              <span className={`hs-kind is-${post.kind}`}>{WORDS[post.kind].label}</span>
              <span className="hs-from cc-parts">
                <Author who={post.who} />
                <span>{post.where}</span>
              </span>
              <span className="hs-text">{post.text}</span>
            </p>
            <Answer post={post} />
            <Under subject={post.trace} about={`${post.who.first}: ${post.text}`} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
