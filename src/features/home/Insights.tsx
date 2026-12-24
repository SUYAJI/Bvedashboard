// Three things Blue has noticed, each a way into the conversation with Blue.
import { Link } from 'react-router-dom';
import { useMember } from '../../show/member.ts';
import { Glyph } from '../../ui/glyphs.tsx';
import { ECOSYSTEM } from '../blue/script.ts';

export function Insights() {
  const { role } = useMember();
  const tiles = [
    {
      ask: 'visualize',
      figure: `$${ECOSYSTEM.circulation.toLocaleString('en-US')}`,
      line: `circulated locally this cycle, up ${ECOSYSTEM.growth}%`,
    },
    { ask: 'report', figure: `${ECOSYSTEM.cooperation}%`, line: 'of agreements cross between pods' },
    { ask: 'people', figure: '2', line: `people your pod is missing a ${role} for` },
  ];
  return (
    <section className="insights" aria-labelledby="insights-title">
      <h2 id="insights-title" className="bv-note">
        Blue noticed
      </h2>
      <ul>
        {tiles.map((tile) => (
          <li key={tile.ask}>
            <Link to={`/blue?ask=${tile.ask}`} className="bv-panel">
              <b className="bv-num">{tile.figure}</b>
              <span>{tile.line}</span>
              <Glyph name="arrow" size={18} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
