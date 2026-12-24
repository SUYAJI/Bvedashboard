// What people around the member are offering, asking for and gathering for, newest first. The
// member can filter by kind and answer a post; a new post arrives every few seconds.
import { useEffect, useState } from 'react';
import { answerPost, useMember } from '../../show/member.ts';
import { initials, PEOPLE } from '../../show/people.ts';
import { POST_WORDS, POSTS, type PostKind } from './data.ts';
import './stream.css';

const EVERY = 6500;
const SHOWN = 4;
const KINDS = Object.keys(POST_WORDS) as PostKind[];

export function Stream() {
  const { answered } = useMember();
  const [filter, setFilter] = useState<PostKind | null>(null);
  const [head, setHead] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => !document.hidden && setHead((h) => h + 1), EVERY);
    return () => window.clearInterval(id);
  }, []);

  const pool = filter ? POSTS.filter((post) => post.kind === filter) : POSTS;
  const posts = Array.from(
    { length: Math.min(SHOWN, pool.length) },
    (_, i) => pool[(head + i) % pool.length],
  );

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
              {POST_WORDS[kind].plural}
            </button>
          ))}
        </div>
      </header>
      <ul>
        {posts.map((post) => {
          const person = PEOPLE[post.who];
          const words = POST_WORDS[post.kind];
          const mine = answered.includes(post.id);
          return (
            <li key={post.id}>
              <span
                className="cc-face is-small"
                aria-hidden="true"
                style={{ ['--hue' as string]: person.hue }}
              >
                {initials(person.name)}
              </span>
              <p>
                <span className={`hs-kind is-${post.kind}`}>{words.label}</span>
                <b>{person.name.split(' ')[0]}</b> · {post.where}
                <span className="hs-text">{post.text}</span>
              </p>
              {post.met ? (
                <span className="hs-met">Met by {PEOPLE[post.met].name.split(' ')[0]}</span>
              ) : mine ? (
                <span className="hs-met">{words.answered}</span>
              ) : (
                <button className="cc-pill" onClick={() => answerPost(post.id)}>
                  {words.answer}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
