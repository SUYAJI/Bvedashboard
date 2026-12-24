// One bucket from the group's funding round: how full it is, who is in, and a way for the member
// to put in an amount of their own choosing. Funding is final, as it is in Cobudget.
import { useState } from 'react';
import { back, useMember } from '../../show/member.ts';
import { AMOUNTS, BUCKET, funders, raised, room } from './fund.ts';
import './fund.css';

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`;

export function Bucket({ t = 0 }: { t?: number }) {
  const me = useMember();
  const [amount, setAmount] = useState<number>(AMOUNTS[1]);
  const total = raised(me.backed, t);
  const left = room(me.credits, me.backed, t);
  const funded = total >= BUCKET.goal;

  return (
    <section className="bk" aria-labelledby="bk-name">
      <p className="bk-kind">
        <i aria-hidden="true" />
        {BUCKET.round} · closes in {BUCKET.closesInDays} days
      </p>
      <h2 id="bk-name">{BUCKET.name}</h2>
      <div
        className="bk-bar"
        role="progressbar"
        aria-label="Funded so far"
        aria-valuemin={0}
        aria-valuemax={BUCKET.goal}
        aria-valuenow={total}
        aria-valuetext={`${dollars(total)} of ${dollars(BUCKET.goal)}`}
      >
        <span style={{ transform: `scaleX(${total / BUCKET.goal})` }} />
      </div>
      <p className="bk-sum" aria-live="polite">
        {funded ? `Funded: ${dollars(BUCKET.goal)}` : `${dollars(total)} of ${dollars(BUCKET.goal)}`} ·{' '}
        {funders(me.backed, t)} funders in the {BUCKET.group}
      </p>
      {funded ? (
        <p className="bk-note">The bucket is full. The hood goes in on Thursday.</p>
      ) : (
        <form
          className="bk-fund"
          onSubmit={(e) => {
            e.preventDefault();
            back(Math.min(amount, left));
          }}
        >
          <fieldset>
            <legend className="cc-sr">Credits to put in</legend>
            {AMOUNTS.map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  name="bk-amount"
                  value={value}
                  checked={amount === value}
                  disabled={value > left}
                  onChange={() => setAmount(value)}
                />
                <span>{value}</span>
              </label>
            ))}
          </fieldset>
          <button className="cc-pill is-action" disabled={amount > left}>
            Fund with {amount} credits
          </button>
        </form>
      )}
      <p className="bk-note" aria-live="polite">
        {me.backed > 0 ? `You have put in ${me.backed} credits. ` : ''}
        {!funded && 'Funding cannot be undone.'}
      </p>
    </section>
  );
}
