// All eight portals, side by side. With their lines, each one also says what is behind it right now.
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useView } from '../../show/live.ts';
import { approach, useEnter } from './enter.ts';
import { Lens } from './Lens.tsx';
import { PORTALS } from './portals.ts';

export function Lenses({ lines = false, className }: { lines?: boolean; className: string }) {
  const said = useView()?.portals;
  const enter = useEnter();
  const list = useRef<HTMLUListElement>(null);

  // The view behind the glass shifts with the pointer. Set on the element itself, so nothing is
  // drawn again by React while the pointer moves.
  const look = (x: number, y: number) => {
    list.current?.style.setProperty('--look-x', String(x));
    list.current?.style.setProperty('--look-y', String(y));
  };

  return (
    <ul
      ref={list}
      className={className}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const box = e.currentTarget.getBoundingClientRect();
        look(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
      }}
      onPointerLeave={() => look(0, 0)}
    >
      {PORTALS.map((portal) => (
        <li key={portal.id}>
          <Link
            to={portal.to}
            onPointerEnter={() => void approach(portal)}
            onFocus={() => void approach(portal)}
            onClick={(e) => enter(e, portal)}
          >
            <Lens src={portal.lens} />
            <span>
              <b>{portal.label}</b>
              {lines && <small>{said?.[portal.id] ?? <span className="cc-wait is-line" />}</small>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
