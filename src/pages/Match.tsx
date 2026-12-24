// Blue proposes, the player agrees. One pairing at a time, with the engine's own five factors as
// the reason. Nothing happens to the other person's posting until Agree is pressed.
import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useSim } from '../sim/store.ts';
import type { Match, Posting, World } from '../sim/types.ts';
import { personName } from '../sim/match.ts';
import { proposalsFor } from '../app/blueprint.ts';
import { Triangle } from '../app/Dna.tsx';
import { Avatar, Meter, actorLink, hoodName } from '../app/ui.tsx';
import { BlueOrb } from '../stage/BlueOrb.tsx';
import { TypewriterText } from '../components/simulations/TypewriterText.tsx';

interface Shown {
  match: Match;
  side: 'need' | 'offer';
  mine: Posting;
  theirs: Posting;
}

function resolve(w: World, match: Match, side: 'need' | 'offer'): Shown | null {
  const a = w.postings.find((p) => p.id === match.sourceId);
  const b = w.postings.find((p) => p.id === match.targetId);
  if (!a || !b) return null;
  return { match, side, mine: a, theirs: b };
}

function sentence(w: World, s: Shown) {
  const who = personName(w, s.theirs.ownerId);
  const first = who.split(' ')[0];
  const where =
    s.theirs.neighborhoodId === s.mine.neighborhoodId
      ? 'in your own pod'
      : `over in ${hoodName(w, s.theirs.neighborhoodId)}`;
  const note = s.match.factors.find((f) => f.label === 'Schedule')?.note.toLowerCase();
  return s.side === 'need'
    ? `${who} is ${where} and offers \u201c${s.theirs.title}\u201d. You asked for \u201c${s.mine.title.toLowerCase()}\u201d. ${first} and you are ${note === 'free at the same times' ? 'free at the same times' : 'not free at quite the same times, which is the weak part'}.`
    : `${who} is ${where} and needs \u201c${s.theirs.title.toLowerCase()}\u201d. You offered \u201c${s.mine.title.toLowerCase()}\u201d. ${s.match.factors.find((f) => f.label === 'Amount')?.note ?? ''}.`;
}

export function MatchPage() {
  const { world, dispatch } = useSim();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [agreed, setAgreed] = useState<{ shown: Shown } | null>(null);
  const [count, setCount] = useState(0);
  const all = useMemo(() => proposalsFor(world), [world]);

  if (!world.player) return <Navigate to="/arrive" replace />;

  const queue = all.filter((p) => !skipped.includes(p.match.id));
  const live = queue[0] ? resolve(world, queue[0].match, queue[0].side) : null;
  const shown = agreed?.shown ?? live;
  const total = queue.length + count;

  if (!shown) {
    return (
      <div className="mx-auto max-w-[560px] py-10">
        <div className="blue-says">
          <BlueOrb size={52} />
          <p>
            {count > 0
              ? 'That is everyone who fits right now. Agreements are kept next week, so let a week pass and I will tell you what happened.'
              : skipped.length
                ? 'You passed on everything I had. Add or change an ask and I will look again.'
                : 'Nobody fits what you have and want this week. Postings change as weeks pass, or you can add an ask.'}
          </p>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className="btn-primary">
            Back to home
          </Link>
          <Link to="/exchange" className="btn-secondary">
            Add an ask or an offer
          </Link>
          {skipped.length > 0 && (
            <button className="btn-quiet" onClick={() => setSkipped([])}>
              Show them again
            </button>
          )}
        </div>
      </div>
    );
  }

  const done = !!agreed;
  const other = shown.theirs.ownerId;
  const href = actorLink(world, other);
  const agree = () => {
    const offerId = shown.side === 'need' ? shown.theirs.id : shown.mine.id;
    const needId = shown.side === 'need' ? shown.mine.id : shown.theirs.id;
    if (dispatch({ type: 'exchange', offerId, needId })) {
      setCount((c) => c + 1);
      setAgreed({ shown });
    }
  };
  const lastYou = world.log.find((l) => l.kind === 'you');

  return (
    <div className="mx-auto max-w-[560px]">
      <div className="flex items-center justify-between text-[0.75rem] font-medium uppercase tracking-[0.1em] text-ink-3">
        <span>Blue&rsquo;s matches</span>
        <span>{done ? `${count} agreed` : `${count + 1} of ${total}`}</span>
      </div>

      <div className="blue-says mt-6">
        <BlueOrb size={48} speaking={!done} />
        <p>
          <TypewriterText
            key={shown.match.id + (done ? 'd' : '')}
            speed={12}
            text={
              done
                ? `Agreed. ${lastYou?.text ?? ''} I have told ${personName(world, other).split(' ')[0]}.`
                : sentence(world, shown)
            }
          />
        </p>
      </div>

      <motion.div
        key={shown.match.id}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="mt-6">
          <Triangle
            agreed={done}
            haveLabel={shown.side === 'need' ? `${personName(world, other).split(' ')[0]} has` : 'You have'}
            wantLabel={shown.side === 'need' ? 'You want' : `${personName(world, other).split(' ')[0]} wants`}
            have={shown.side === 'need' ? shown.theirs.title : shown.mine.title}
            want={shown.side === 'need' ? shown.mine.title : shown.theirs.title}
          />
        </div>

        <div className="mt-6 rounded-[16px] border border-rule bg-card p-4">
          <div className="flex items-center gap-3">
            <Avatar w={world} id={other} size={40} link={false} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold">
                {href ? (
                  <Link to={href} className="hover:underline">
                    {personName(world, other)}
                  </Link>
                ) : (
                  personName(world, other)
                )}
              </div>
              <div className="text-[0.86rem] text-ink-3">{hoodName(world, shown.theirs.neighborhoodId)}</div>
            </div>
            <div className="text-right">
              <div className="num text-[1.5rem] font-semibold leading-none text-blue-deep">
                {Math.round(shown.match.score * 100)}%
              </div>
              <div className="text-[0.72rem] text-ink-3">fit</div>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {shown.match.factors.map((f) => (
              <li
                key={f.label}
                className="grid grid-cols-[74px_64px_minmax(0,1fr)] items-center gap-3 text-[0.84rem]"
              >
                <span className="text-ink-3">{f.label}</span>
                <Meter value={f.score} tone="blue" thin label={f.label} />
                <span className="text-ink-2">{f.note}</span>
              </li>
            ))}
          </ul>
          {shown.match.gate && !done && (
            <p className="mt-4 rounded-[10px] bg-gold-tint px-3 py-2 text-[0.86rem] text-gold">
              {shown.match.gate}
            </p>
          )}
        </div>
      </motion.div>

      <p className="mt-5 text-[0.82rem] text-ink-3">
        {done
          ? 'Hours are kept the week after they are agreed. Let a week pass to see it happen.'
          : 'Blue can propose. Only you can agree, and nothing changes for them until you do.'}
      </p>
      <div className="mt-3 flex gap-3 pb-4">
        {done ? (
          <>
            <Link to="/" className="btn-secondary !min-h-[52px] !rounded-[14px] !px-6">
              Home
            </Link>
            <button
              className="btn-primary !min-h-[52px] flex-1 !rounded-[14px] !text-[1rem]"
              onClick={() => setAgreed(null)}
            >
              {queue.length ? 'Next match' : 'Done'}
            </button>
          </>
        ) : (
          <>
            <button
              className="btn-secondary !min-h-[52px] !rounded-[14px] !px-6"
              onClick={() => setSkipped([...skipped, shown.match.id])}
            >
              Not now
            </button>
            <button
              className="btn-primary !min-h-[52px] flex-1 !rounded-[14px] !text-[1rem]"
              onClick={agree}
              disabled={!!shown.match.gate}
            >
              Agree to this
            </button>
          </>
        )}
      </div>
    </div>
  );
}
