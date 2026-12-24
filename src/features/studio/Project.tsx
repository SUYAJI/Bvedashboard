// Tonight's project at the foot of Blue's panel: how much the room has raised, and three ways to
// put community credits behind it.
import { back, useMember } from '../../show/member.ts';
import { canBack, PROJECT, raisedAt, TIERS } from './project.ts';

const dollars = (n: number) => `$${n.toLocaleString('en-US')}`;

export function Project({ t }: { t: number }) {
  const me = useMember();
  const raised = raisedAt(t, me.backed);
  const funded = raised >= PROJECT.goal;

  return (
    <section className="pj" aria-labelledby="pj-name">
      <p className="pj-kind">
        <i aria-hidden="true" />
        Tonight’s project
      </p>
      <h2 id="pj-name">{PROJECT.name}</h2>
      <div
        className="pj-bar"
        role="progressbar"
        aria-label="Raised so far"
        aria-valuemin={0}
        aria-valuemax={PROJECT.goal}
        aria-valuenow={raised}
        aria-valuetext={`${dollars(raised)} of ${dollars(PROJECT.goal)}`}
      >
        <span style={{ transform: `scaleX(${raised / PROJECT.goal})` }} />
      </div>
      <p className="pj-sum" aria-live="polite">
        {funded
          ? `Funded: ${dollars(PROJECT.goal)} from the ${PROJECT.fund}`
          : `${dollars(raised)} of ${dollars(PROJECT.goal)} from the ${PROJECT.fund}`}
        {me.backed > 0 && <span> · {me.backed} credits from you</span>}
      </p>
      <ul className="pj-tiers" aria-label="Back it with credits">
        {TIERS.map((tier, i) => (
          <li key={tier.id}>
            <button
              className={`cc-pill${i === 0 ? ' is-action' : ''}`}
              onClick={() => back(tier.credits)}
              disabled={funded || !canBack(me.credits, tier.id)}
            >
              {tier.label} · {tier.credits}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
