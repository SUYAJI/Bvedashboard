// Everything the member has put out this cycle, and where each one stands.
import { take, type Page } from '../../show/live.ts';
import { Under } from '../trace/Under.tsx';
import { KINDS } from './kinds.ts';

export function Yours({ posts }: { posts: Page<'creator'>['yours'] }) {
  if (!posts.length) return null;
  return (
    <section className="cr-yours cc-glass-day" aria-labelledby="cr-yours">
      <h2 id="cr-yours">What you have put out</h2>
      <ul>
        {posts.map((post) => (
          <li key={post.id}>
            <p>
              <span className={`cr-kind is-${post.kind}`}>{KINDS[post.kind].label}</span>
              <b>{post.title}</b>
              <span>{post.state}</span>
            </p>
            {post.undo && (
              <button
                className="cc-pill"
                onClick={() => void take(post.undo!)}
                aria-label={`Take back: ${post.title}`}
              >
                Take back
              </button>
            )}
            <Under subject={post.trace} about={post.title} compact />
          </li>
        ))}
      </ul>
    </section>
  );
}
