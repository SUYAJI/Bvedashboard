// A small stepper for hours, from one to the most there are.
import { Icon } from '../identity/Icon.tsx';
import './hours.css';

interface HoursProps {
  value: number;
  most: number;
  onChange: (hours: number) => void;
  /** What the hours are for, for someone who cannot see where the stepper sits. */
  about: string;
}

export function Hours({ value, most, onChange, about }: HoursProps) {
  return (
    <div className="ui-hours" role="group" aria-label={`Hours: ${about}`}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="One hour less"
      >
        <Icon name="minus" size={18} />
      </button>
      <output>
        {value} {value === 1 ? 'hour' : 'hours'}
      </output>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= most}
        aria-label="One hour more"
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}
