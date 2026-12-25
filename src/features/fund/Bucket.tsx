// A bucket from the cohort's funding round: how full it is, who is in, and a way for the member to
// put in credits of their own. One credit covers one dollar, and funding is final. Home shows the
// one nearest the member, and a place shows its own.
import { useState } from 'react';
import { take, useView, type View } from '../../show/live.ts';
import { Under } from '../trace/Under.tsx';
import './fund.css';

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`;

/** The bucket nearest the member. Brief, it says how full it is and leaves the rest for later. */
export function Bucket({ brief = false }: { brief?: boolean }) {
  const view = useView();
  if (!view) {
    return (
      <section className="bk" aria-label="Funding round">
        <span className="cc-wait is-line" aria-label="Reading the funding round" />
      </section>
    );
  }
  if (!view.bucket) {
    return (
      <section className="bk" aria-labelledby="bk-name">
        <h2 id="bk-name">Every bucket is full</h2>
        <p className="bk-note">The next one opens when a place asks the cohort for funding.</p>
      </section>
    );
  }
  return <BucketOf bucket={view.bucket} pays={view.pays} brief={brief} />;
}

interface BucketOfProps {
  bucket: NonNullable<View['bucket']>;
  pays: View['pays'];
  /** What it is called, where the page has already said whose it is. */
  title?: string;
  brief?: boolean;
}

export function BucketOf({ bucket, pays, title, brief = false }: BucketOfProps) {
  return (
    <section className={`bk${brief ? ' is-brief' : ''}`} aria-labelledby="bk-name">
      {!brief && (
        <p className="bk-kind">
          <i aria-hidden="true" />
          {bucket.round ?? bucket.group}
          {bucket.closesInDays !== null && ` · closes in ${bucket.closesInDays} days`}
        </p>
      )}
      <h2 id="bk-name">{title ?? `${bucket.name}: ${bucket.purpose.toLowerCase()}`}</h2>
      <div
        className="bk-bar"
        role="progressbar"
        aria-label="Funded so far"
        aria-valuemin={0}
        aria-valuemax={bucket.goal}
        aria-valuenow={bucket.raised}
        aria-valuetext={`${dollars(bucket.raised)} of ${dollars(bucket.goal)}`}
      >
        <span style={{ transform: `scaleX(${bucket.raised / bucket.goal})` }} />
      </div>
      <p className="bk-sum cc-parts" aria-live="polite">
        <span>
          {dollars(bucket.raised)} of {dollars(bucket.goal)}
        </span>
        {!brief && (
          <span>
            {bucket.funders} {bucket.funders === 1 ? 'funder' : 'funders'} in the {bucket.group}
          </span>
        )}
      </p>
      {!brief && <Fund bucket={bucket} pays={pays} />}
    </section>
  );
}

/** Putting in credits of the member's own, or how to come by the first ones. */
function Fund({ bucket, pays }: Omit<BucketOfProps, 'title' | 'brief'>) {
  const [chosen, setChosen] = useState(20);
  const open = bucket.amounts.filter((amount) => amount.step);
  const pick = open.find((amount) => amount.credits === chosen) ?? open.at(-1);
  return (
    <>
      {pick && (
        <form
          className="bk-fund"
          onSubmit={(e) => {
            e.preventDefault();
            if (pick.step) void take(pick.step);
          }}
        >
          <fieldset>
            <legend className="cc-sr">Credits to put in</legend>
            {bucket.amounts.map(({ credits, step }) => (
              <label key={credits}>
                <input
                  type="radio"
                  name="bk-amount"
                  value={credits}
                  checked={pick.credits === credits}
                  disabled={!step}
                  onChange={() => setChosen(credits)}
                />
                <span>{credits}</span>
              </label>
            ))}
          </fieldset>
          <button className="cc-pill is-action">Fund with {pick.credits} credits</button>
        </form>
      )}
      <p className="bk-note" aria-live="polite">
        {bucket.backed > 0 ? `You have put in ${bucket.backed} credits. ` : ''}
        {pick
          ? 'Funding cannot be undone.'
          : `You need credits to put in. Telling Blue what you have or need earns ${pays.answer}, and a guided experience earns ${pays.lesson}.`}
      </p>
      <p className="bk-under">
        <Under subject={bucket.trace} about={bucket.name} />
      </p>
    </>
  );
}
