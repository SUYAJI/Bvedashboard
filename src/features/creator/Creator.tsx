// Saying something to the cohort: an offer, a request or a gathering, in the member's own words.
// While they type, the token it will become takes shape, along with who it already fits.
import { useDeferredValue, useState } from 'react';
import { OnPhoto } from '../../identity/OnPhoto.tsx';
import { take, usePage, type Page } from '../../show/live.ts';
import { PortalPage } from '../portals/PortalPage.tsx';
import { Around } from './Around.tsx';
import { KINDS, TIMES, WEEKS, type Kind, type Time } from './kinds.ts';
import { Token } from './Token.tsx';
import { Yours } from './Yours.tsx';
import './creator.css';

type Reading = Page<'creator'>;

interface PickProps<Value extends string | number> {
  legend: string;
  name: string;
  options: ReadonlyArray<{ value: Value; label: string }>;
  value: Value;
  onPick: (value: Value) => void;
}

function Pick<Value extends string | number>({ legend, name, options, value, onPick }: PickProps<Value>) {
  return (
    <fieldset className="cr-pick">
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onPick(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export default function Creator() {
  const [kind, setKind] = useState<Kind>('offer');
  const [text, setText] = useState('');
  const [spaceId, setSpaceId] = useState<string>();
  const [weeks, setWeeks] = useState(1);
  const [schedule, setSchedule] = useState<Time>('weekend');
  /** The token that has just been minted, held up until the member starts on another. */
  const [made, setMade] = useState<Reading | null>(null);

  // Typing never waits for the engine. It reads what has been typed as soon as it is free to.
  const said = useDeferredValue(text);
  const reading = usePage({
    name: 'creator',
    draft: kind === 'event' ? { kind, text: said, spaceId, weeks, schedule } : { kind, text: said },
  });
  const words = KINDS[kind];
  // What is on the wheel now, unless it was read for another kind of thing.
  const now = reading?.kind === kind ? reading : undefined;

  async function post() {
    if (!now?.step || now.text !== text.trim().replace(/\s+/g, ' ')) return;
    if (await take(now.step)) {
      setMade(now);
      setText('');
    }
  }
  const change = (next: string) => {
    setMade(null);
    setText(next);
  };

  return (
    <PortalPage portal="creator" className="cr">
      <div className="cr-say">
        <OnPhoto className="po-head">
          <h1>Creator</h1>
          <p>Say it the way you would say it.</p>
        </OnPhoto>
        <form
          className="cr-form cc-glass-day"
          onSubmit={(e) => {
            e.preventDefault();
            void post();
          }}
        >
          <Pick
            legend="What it is"
            name="cr-kind"
            options={(Object.keys(KINDS) as Kind[]).map((value) => ({ value, label: KINDS[value].label }))}
            value={kind}
            onPick={(next) => {
              setKind(next);
              setMade(null);
            }}
          />
          <label className="cr-text">
            <span className="cc-sr">{words.ask}</span>
            <textarea
              value={text}
              onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.shiftKey) return;
                e.preventDefault();
                void post();
              }}
              placeholder={words.example}
              rows={3}
              maxLength={110}
            />
          </label>
          {kind === 'event' && now && (
            <>
              <label className="cr-room">
                Where
                <select value={now.room?.id ?? ''} onChange={(e) => setSpaceId(e.target.value)}>
                  {now.rooms.map((room) => (
                    <option key={room.id} value={room.id} disabled={!room.free}>
                      {room.name}, {room.hood}
                      {room.free ? '' : ' (taken then)'}
                    </option>
                  ))}
                </select>
              </label>
              <Pick legend="When" name="cr-week" options={WEEKS} value={weeks} onPick={setWeeks} />
              <Pick
                legend="At what time"
                name="cr-time"
                options={TIMES}
                value={schedule}
                onPick={setSchedule}
              />
            </>
          )}
          <button className="cc-pill is-action" disabled={!now?.step}>
            {words.post}
          </button>
        </form>
      </div>

      <Token reading={made ?? now} minted={made !== null} />
      <Around reading={made ?? now} minted={made !== null} onStart={change} />
      <Yours posts={reading?.yours ?? []} />
    </PortalPage>
  );
}
