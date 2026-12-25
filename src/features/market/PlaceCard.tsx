// Something a place offers from its spare capacity. Until the place is open it is still in mist,
// and the way to it is to help open the place.
import { Link } from 'react-router-dom';
import { take } from '../../show/live.ts';
import { Under } from '../trace/Under.tsx';
import { photoAt } from './photos.ts';
import type { Market } from './price.ts';
import './post-card.css';

export function PlaceCard({ offer }: { offer: Market['places'][number] }) {
  return (
    <article className={`pc-post is-place${offer.opening ? ' is-opening' : ''}`}>
      <div className="pc-photo">
        <img src={photoAt(offer.projectId, offer.title)} alt="" loading="lazy" />
        <p className="pc-price">
          <b>{offer.credits}</b> credits
        </p>
        <Under subject={offer.trace} about={offer.title} compact />
      </div>
      <div className="pc-words">
        <h3>{offer.title}</h3>
        <p>{offer.detail}</p>
        <p className="pc-by cc-parts">
          <span>
            <Link to={`/projects/${offer.projectId}`}>{offer.who.name}</Link>
          </span>
          <span>{offer.hood}</span>
        </p>
      </div>
      <div className="pc-do">
        {offer.opening ? (
          <Link className="cc-pill" to={`/projects/${offer.projectId}`}>
            Help it open<span className="cc-sr">: {offer.who.name}</span>
          </Link>
        ) : offer.step ? (
          <button className="cc-pill is-voice" onClick={() => void take(offer.step!)}>
            Use {offer.credits} credits<span className="cc-sr">: {offer.title}</span>
          </button>
        ) : (
          <p className="pc-blocked">{offer.blocked}</p>
        )}
      </div>
    </article>
  );
}
