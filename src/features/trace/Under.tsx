// The way under the surface of a card. It is the same control everywhere, so a visitor who has
// used it once knows it on every card.
import { Icon } from '../../identity/Icon.tsx';
import { openTrace } from './store.ts';
import './under.css';

interface UnderProps {
  /** What the trace is asked for. */
  subject: string;
  /** What the card is about, for someone who cannot see where the button sits. */
  about: string;
  /** Only the mark, where a card has no room for the words. */
  compact?: boolean;
}

export function Under({ subject, about, compact = false }: UnderProps) {
  return (
    <button
      type="button"
      className={`cc-under${compact ? ' is-compact' : ''}`}
      onClick={() => openTrace(subject)}
      aria-haspopup="dialog"
      aria-label={`Under the surface: ${about}`}
      title="Under the surface"
    >
      <Icon name="under" size={compact ? 18 : 16} />
      {!compact && <span>Under the surface</span>}
    </button>
  );
}
