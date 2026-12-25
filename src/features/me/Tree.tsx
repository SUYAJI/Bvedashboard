// The member's branch of the Community Resource Tree: sector, then kind, then each token they own,
// with the tokens it holds under it and who each kind is shared with.
import { Under } from '../trace/Under.tsx';
import { KIND_LABEL, title, type Me, type Token } from './modules.ts';

function Leaf({ token }: { token: Token }) {
  return (
    <li>
      <div className="me-token">
        <p>
          <b>{token.name}</b>
          {token.amount && <span>{token.amount}</span>}
        </p>
        <Under subject={token.subject} about={token.name} compact />
      </div>
      {token.holds.length > 0 && (
        <ul className="me-held">
          {token.holds.map((held) => (
            <Leaf key={held.address} token={held} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function Tree({ me }: { me: Me }) {
  return (
    <section className="me-tree cc-glass-day" aria-labelledby="me-tree-title">
      <header>
        <h2 id="me-tree-title">Your branch of the Resource Tree</h2>
        <p>
          {me.tokens} DDATs, each one a record you own. The community’s tree is every member’s branch
          together, and matching reads from it.
        </p>
      </header>
      <ul className="me-sectors">
        {me.tree.map((sector) => (
          <li key={sector.sector}>
            <h3>{title(sector.sector)}</h3>
            {sector.kinds.map((kind) => (
              <div key={kind.kind} className="me-kind">
                <p className="me-kind-name">
                  {KIND_LABEL[kind.kind]}
                  <span>Shared with: {kind.shared.toLowerCase()}</span>
                </p>
                <ul>
                  {kind.tokens.map((token) => (
                    <Leaf key={token.address} token={token} />
                  ))}
                </ul>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}
