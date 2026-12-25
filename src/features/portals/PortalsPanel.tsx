// The eight portals over whatever screen the member is on, so going from one to another does not go
// through Home. Loaded the first time it is opened.
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Icon } from '../../identity/Icon.tsx';
import { Lenses } from './Lenses.tsx';
import './portals-panel.css';

export default function PortalsPanel({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const from = useRef(pathname);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();
  }, []);

  // Choosing the portal the member is already in only closes the panel.
  useEffect(() => {
    if (pathname !== from.current) dialog.current?.close();
  }, [pathname]);

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape already closes a modal dialog; this only adds closing on a backdrop click, and when a portal is chosen
    <dialog
      ref={dialog}
      className="cc cc-glass-day pt-panel"
      aria-label="Portals"
      onClose={onClose}
      onClick={(e) => {
        const link = (e.target as Element).closest('a');
        if (e.target === dialog.current || link?.getAttribute('href') === pathname) dialog.current?.close();
      }}
    >
      <button
        type="button"
        className="cc-pill is-bare pt-close"
        onClick={() => dialog.current?.close()}
        aria-label="Close"
      >
        <Icon name="close" size={22} />
      </button>
      <Lenses lines className="pt-lenses" />
    </dialog>
  );
}
