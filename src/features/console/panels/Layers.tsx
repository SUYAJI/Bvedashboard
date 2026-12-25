// The four layers of the ecosystem, one floor above another, and the network under all of them.
import { useState } from 'react';
import { LAYERS, type LayerId } from '../areas.ts';
import { count, dollars, soFar, weekOn } from '../figures.ts';
import { At, useLitLayer } from '../StageView.tsx';
import { useTime } from '../time.ts';
import type { PanelProps } from './panels.ts';

const ABOUT: Record<LayerId, { does: string; name: string; line: string }> = {
  restore: {
    does: 'Restore',
    name: 'Community Economic Development Cooperation',
    line: 'Local community trusts that govern land, housing, food and enterprise regeneration.',
  },
  train: {
    does: 'Train',
    name: 'Orchestrator Academy',
    line: 'People trained to manage cooperation systems, one of them looking after every pod.',
  },
  reinvest: {
    does: 'Reinvest',
    name: 'Cooperation Fund',
    line: 'Dues and revenue go back into community commons, operating support and new cooperations.',
  },
  power: {
    does: 'Power',
    name: 'CACOON',
    line: 'The sovereign AI platform under everything : each person’s own agent, their tokens and their records.',
  },
};

export function Layers({ data, weeks }: PanelProps) {
  const { day } = useTime();
  const [open, setOpen] = useState<LayerId | null>(null);
  useLitLayer(open);
  const so = soFar(weeks, day);
  const week = weekOn(weeks, day);
  const { under } = data;
  const trained = week.levels.filter((level) => level >= 2).length;

  const facts: Record<LayerId, Array<[string, string]>> = {
    restore: [
      ['Places open', String(so.open)],
      ['Being built', String(so.building)],
      ['Meals shared', count(so.meals)],
    ],
    train: [
      ['Pods with a steward', String(data.pods.filter((pod) => pod.steward).length)],
      ['People others count on', String(trained)],
    ],
    reinvest: [
      ['Sent to places', dollars(so.sent)],
      ['Held for what comes next', dollars(week.fund)],
    ],
    power: [
      ['Agents', String(under.agents)],
      [under.signed ? 'Signed records' : 'Records', count(under.records)],
      ['Questions carried, paid in SynergyFuel', String(under.questions)],
      ['HoloFuel a day to its hosts', String(under.holofuel)],
    ],
  };

  return (
    <>
      <p className="co-lead">Four parts, each standing on the one below.</p>
      <ul className="co-layers">
        {[...LAYERS].reverse().map((layer) => {
          const { does, name, line } = ABOUT[layer];
          const isOpen = open === layer;
          return (
            <li key={layer} className={`is-${layer}${isOpen ? ' is-open' : ''}`}>
              <h2>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : layer)}>
                  <b>{does}</b>
                  <span>{name}</span>
                </button>
              </h2>
              {isOpen && (
                <div>
                  <p>{line}</p>
                  <dl>
                    {facts[layer].map(([what, n]) => (
                      <div key={what}>
                        <dt>{what}</dt>
                        <dd>{n}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {LAYERS.map((layer) => (
        <At
          key={layer}
          data={data}
          name={`layer:${layer}`}
          className={`is-layer is-${layer}${open && open !== layer ? ' is-back' : ''}`}
        >
          {ABOUT[layer].does}
        </At>
      ))}
    </>
  );
}
