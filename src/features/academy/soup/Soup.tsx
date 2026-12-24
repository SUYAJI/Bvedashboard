// Stone Soup. A pot with a stone in it, neighbors who each have a little, and two things nobody
// thought to bring. The member asks, matches and agrees until there is a dinner.
import { useState } from 'react';
import { PEOPLE, type PersonId } from '../../../show/people.ts';
import { Avatar } from '../../../ui/Avatar.tsx';
import { Glyph } from '../../../ui/glyphs.tsx';
import { Lesson } from '../Lesson.tsx';

const HAVES: Array<{ who: PersonId; has: string; color: string }> = [
  { who: 'dario', has: 'carrots', color: '#ff9d4d' },
  { who: 'june', has: 'onions', color: '#e8d7a0' },
  { who: 'tomas', has: 'barley', color: '#d9b36c' },
  { who: 'hana', has: 'salt', color: '#f3f6fc' },
  { who: 'priya', has: 'greens', color: '#7fe3b4' },
  { who: 'marcus', has: 'bread', color: '#c98f52' },
];

const WANTS: Array<{ id: string; want: string; who: PersonId; has: string }> = [
  { id: 'bowls', want: 'Forty bowls', who: 'dee', has: 'a stack from the old diner' },
  { id: 'table', want: 'One long table', who: 'bao', has: 'sawhorses and three doors' },
];

const NEEDED = 4;
const CAPTIONS = [
  'It starts with a pot of water and one stone.',
  'Nobody thinks they have enough. Ask what each person has anyway.',
  'Two things are still missing. Blue found who has them.',
];

export default function Soup() {
  const [stone, setStone] = useState(false);
  const [added, setAdded] = useState<PersonId[]>([]);
  const [agreed, setAgreed] = useState<string[]>([]);

  const step = !stone ? 0 : added.length < NEEDED ? 1 : 2;
  const done = agreed.length === WANTS.length;
  const feeds = added.length * 6 + agreed.length * 8;
  const level = Math.min(1, (stone ? 0.18 : 0.1) + added.length * 0.12);

  const replay = () => {
    setStone(false);
    setAdded([]);
    setAgreed([]);
  };

  return (
    <Lesson
      id="soup"
      step={step}
      done={done}
      caption={CAPTIONS[step]}
      action={step === 0 ? { label: 'Drop in the stone', onClick: () => setStone(true) } : undefined}
      onReplay={replay}
    >
      <div className="soup">
        <div className="soup-pot">
          <svg viewBox="0 0 200 170" role="img" aria-label={`A pot of soup that feeds ${feeds}`}>
            <defs>
              <clipPath id="soup-inside">
                <path d="M30 52h140v62a44 44 0 0 1-44 44H74a44 44 0 0 1-44-44z" />
              </clipPath>
            </defs>
            <g clipPath="url(#soup-inside)">
              <rect
                className="soup-broth"
                x="30"
                width="140"
                y={158 - level * 106}
                height={level * 106 + 2}
              />
              {added.map((who, i) => {
                const item = HAVES.find((h) => h.who === who)!;
                return [0, 1, 2].map((k) => (
                  <circle
                    key={`${who}${k}`}
                    className="soup-bit"
                    cx={48 + ((i * 41 + k * 53) % 104)}
                    cy={150 - level * 96 + ((i * 17 + k * 29) % 22)}
                    r={3.4 + (k % 2)}
                    fill={item.color}
                  />
                ));
              })}
              {stone && <ellipse className="soup-stone" cx="100" cy="147" rx="15" ry="9" />}
            </g>
            <path className="soup-rim" d="M30 52h140v62a44 44 0 0 1-44 44H74a44 44 0 0 1-44-44z" />
            <path className="soup-rim" d="M20 52h160M30 74H14M170 74h16" />
            {stone && (
              <g className="soup-steam">
                <path d="M78 38c-6-8 6-12 0-20" />
                <path d="M100 40c-6-8 6-12 0-22" />
                <path d="M122 38c-6-8 6-12 0-20" />
              </g>
            )}
          </svg>
          <p className="soup-feeds">
            <span className="bv-note">Feeds</span>
            <b className="bv-num">{feeds}</b>
          </p>
        </div>

        {step >= 1 && (
          <ul className="soup-people" aria-label="Your neighbors">
            {HAVES.map((h) => {
              const inPot = added.includes(h.who);
              return (
                <li key={h.who}>
                  <button
                    className={inPot ? 'is-in' : ''}
                    onClick={() => setAdded((prev) => (prev.includes(h.who) ? prev : [...prev, h.who]))}
                    disabled={inPot}
                  >
                    <Avatar person={PEOPLE[h.who]} size={2.2} />
                    <span>
                      <b>{PEOPLE[h.who].name.split(' ')[0]}</b>
                      {inPot ? `added ${h.has}` : `has ${h.has}`}
                    </span>
                    <i style={{ background: h.color }} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {step >= 2 && (
          <ul className="soup-matches" aria-label="Matches Blue found">
            {WANTS.map((w) => {
              const signed = agreed.includes(w.id);
              return (
                <li key={w.id} className={signed ? 'is-agreed' : ''}>
                  <p>
                    <span className="bv-tag is-want">Want</span>
                    {w.want}
                  </p>
                  <p>
                    <span className="bv-tag is-have">Have</span>
                    {PEOPLE[w.who].name.split(' ')[0]} has {w.has}
                  </p>
                  {signed ? (
                    <span className="soup-signed">
                      <Glyph name="agree" size={16} stroke={2} /> Agreed
                    </span>
                  ) : (
                    <button className="bv-btn is-agree" onClick={() => setAgreed((prev) => [...prev, w.id])}>
                      <Glyph name="agree" size={16} stroke={2} /> Agree
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Lesson>
  );
}
