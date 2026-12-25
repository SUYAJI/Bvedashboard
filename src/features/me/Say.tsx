// One line the member adds to their Blueprint in their own words. What they type becomes a token.
import { useId, useState, type FormEvent } from 'react';
import type { Declared } from '../../network/engine.ts';
import { take } from '../../show/live.ts';

interface SayProps {
  what: Declared;
  label: string;
  placeholder: string;
}

export function Say({ what, label, placeholder }: SayProps) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    const taken = await take({ type: 'declare', what, text });
    setNote(taken ? 'Added. It is a DDAT you own now.' : 'Your Blueprint already holds that.');
  };

  return (
    <form className="me-say" onSubmit={(e) => void submit(e)}>
      <label htmlFor={id}>{label}</label>
      <div>
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          maxLength={120}
          autoComplete="off"
        />
        <button type="submit" className="cc-pill is-voice" disabled={!draft.trim()}>
          Add
        </button>
      </div>
      <p className="me-said" role="status">
        {note}
      </p>
    </form>
  );
}
