// Find your role. Five choices, and with each one the ring of nine roles shifts toward where the
// member leans. The last step hands them the role and lets them keep it.
import { useState } from 'react';
import { take, useRole } from '../../../show/live.ts';
import { Glyph } from '../../../ui/glyphs.tsx';
import { ROLES, ROLE_IDS } from '../../blueprint/roles.ts';
import { Lesson } from '../Lesson.tsx';
import { QUESTIONS, ranked, score } from './quiz.ts';

const TAU = Math.PI * 2;

export default function FindRole() {
  const role = useRole();
  const [answers, setAnswers] = useState<number[]>([]);
  const [kept, setKept] = useState(false);

  const asked = answers.length;
  const revealed = asked === QUESTIONS.length;
  const scores = score(answers);
  const order = ranked(scores);
  const top = Math.max(1, scores[order[0]]);
  const [first, second] = order;
  const question = QUESTIONS[asked];

  const replay = () => {
    setAnswers([]);
    setKept(false);
  };
  const keep = () => {
    void take({ type: 'set-archetype', archetype: first });
    setKept(true);
  };

  return (
    <Lesson
      id="dna"
      step={asked}
      done={kept}
      caption={
        revealed
          ? `You lean ${first}, with ${second} behind it.`
          : asked === 0
            ? 'No right answers. Pick the one that sounds like you.'
            : 'Watch the ring. It moves with every choice.'
      }
      action={
        revealed
          ? { label: role === first ? `Keep ${first}` : `Make ${first} mine`, onClick: keep }
          : undefined
      }
      onReplay={replay}
    >
      <div className="dna">
        <div
          className="dna-ring"
          role="img"
          aria-label={asked ? `Leaning ${first}` : 'Nine roles, none chosen yet'}
        >
          {ROLE_IDS.map((id, i) => {
            const a = (i / ROLE_IDS.length) * TAU - Math.PI / 2;
            const weight = scores[id] / top;
            const lead = asked > 0 && id === first;
            return (
              <span
                key={id}
                className={`dna-role${lead ? ' is-lead' : ''}${scores[id] ? ' is-lit' : ''}`}
                style={{
                  left: `${50 + Math.cos(a) * 40}%`,
                  top: `${50 + Math.sin(a) * 40}%`,
                  ['--w' as string]: asked ? weight : 0,
                }}
              >
                <i>
                  <Glyph name={id} size={22} />
                </i>
                {id}
              </span>
            );
          })}
          <div className="dna-core">
            {revealed ? (
              <>
                <Glyph name={first} size={44} />
                <b>{first}</b>
              </>
            ) : (
              <b className="bv-num">
                {asked}
                <span>/{QUESTIONS.length}</span>
              </b>
            )}
          </div>
        </div>

        <div className="dna-side">
          {revealed ? (
            <div className="dna-result">
              <p className="bv-eyebrow">Your Blueprint DNA</p>
              <h2>{first}</h2>
              <p>{ROLES[first].line}</p>
              <p className="dna-second">
                <Glyph name={second} size={18} /> {second} behind it
              </p>
            </div>
          ) : (
            <fieldset className="dna-question" key={asked}>
              <legend>{question.prompt}</legend>
              {question.options.map((option, i) => (
                <button key={option.text} onClick={() => setAnswers((prev) => [...prev, i])}>
                  {option.text}
                </button>
              ))}
            </fieldset>
          )}
        </div>
      </div>
    </Lesson>
  );
}
