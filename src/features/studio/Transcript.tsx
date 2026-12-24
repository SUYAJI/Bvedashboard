// The Listen view: the conversation as running text, newest line largest, with the picture held
// still behind it.
import { PEOPLE } from '../../show/people.ts';
import { SPEAKERS, type Speaker } from './episode.ts';
import './transcript.css';

const SHOWN = 5;

export function Transcript({ lines }: { lines: Array<{ id: string; who: Speaker; text: string }> }) {
  const recent = lines.slice(-SHOWN);
  return (
    <ol className="tr" aria-label="What is being said" aria-live="polite" aria-relevant="additions">
      {recent.map((line, i) => (
        <li key={line.id} className={i === recent.length - 1 ? 'is-now' : ''}>
          <b>{PEOPLE[SPEAKERS[line.who].person].name.split(' ')[0]}</b>
          <span>{line.text}</span>
        </li>
      ))}
    </ol>
  );
}
