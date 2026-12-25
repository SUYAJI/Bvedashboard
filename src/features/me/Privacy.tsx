// Who may see each part of the member's Blueprint. Narrowing a field withdraws its tokens from the
// spaces left out, and matching only uses what a person is allowed to see.
import { take } from '../../show/live.ts';
import { FIELDS, LEVELS, type Me } from './modules.ts';

export function Privacy({ privacy }: { privacy: Me['privacy'] }) {
  return (
    <section className="me-privacy cc-glass-day" aria-labelledby="me-privacy-title">
      <header>
        <h2 id="me-privacy-title">Who can see what</h2>
        <p>Your data stays with you. Each part goes only as far as you set it here.</p>
      </header>
      {FIELDS.map((field) => (
        <fieldset key={field.id}>
          <legend>
            {field.label}
            <span>{field.holds}</span>
          </legend>
          <div className="me-levels">
            {LEVELS.map((level) => (
              <label key={level.id}>
                <input
                  type="radio"
                  name={`privacy-${field.id}`}
                  checked={privacy[field.id] === level.id}
                  onChange={() => void take({ type: 'set-permission', field: field.id, level: level.id })}
                />
                <span>{level.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </section>
  );
}
