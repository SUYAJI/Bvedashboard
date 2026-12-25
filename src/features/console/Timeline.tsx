// The ninety days as a line along the foot of the console. It plays, and it can be taken hold of.
// The days after today are the engine's own run of what comes next.
import { useEffect, useRef } from 'react';
import { Icon } from '../../identity/Icon.tsx';
import { openings, soFar, type ConsoleData, type Week } from './figures.ts';
import { time, useTime } from './time.ts';

/** How many days the news of an opening stays up. */
const NEWS = 7;

export function Timeline({ data, weeks }: { data: ConsoleData; weeks: Week[] }) {
  const { day, playing } = useTime();
  const line = useRef<HTMLDivElement>(null);
  const opened = openings(data, weeks);
  const news = opened.findLast((place) => place.day > 1 && place.day <= day && day - place.day < NEWS);
  const { open } = soFar(weeks, day);
  const across = (at: number) => `${((at - 1) / (data.length - 1)) * 100}%`;

  useEffect(
    () => time.follow((at) => line.current?.style.setProperty('--at', String((at - 1) / (data.length - 1)))),
    [data.length],
  );

  return (
    <section className="co-time" aria-label="The cycle">
      <button
        type="button"
        className="cc-pill is-on co-play"
        onClick={playing ? time.pause : time.play}
        aria-label={
          playing ? 'Pause the cycle' : day >= data.length ? 'Play the cycle again' : 'Play the cycle'
        }
      >
        <Icon name={playing ? 'pause' : 'play'} size={22} />
      </button>
      <div className="co-when" aria-hidden="true">
        <b>Day {day}</b>
        <span>{day > data.today ? 'Expected' : day === data.today ? 'Today' : 'As it was'}</span>
      </div>
      <div ref={line} className="co-line">
        <i className="co-gone" />
        <i className="co-today" style={{ left: across(data.today) }} />
        {opened.map((place) => (
          <i
            key={place.id}
            className={`co-mark${place.day <= day ? ' is-past' : ''}`}
            style={{ left: across(place.day) }}
          />
        ))}
        <p className={`co-news${news ? ' is-up' : ''}`} aria-hidden="true">
          {news && `${news.name} opens`}
        </p>
        <input
          type="range"
          min={1}
          max={data.length}
          step={1}
          value={day}
          onChange={(e) => time.go(Number(e.target.value))}
          aria-label="Day of the cycle"
          aria-valuetext={`Day ${day} of ${data.length}, ${open} ${open === 1 ? 'place' : 'places'} open`}
        />
      </div>
    </section>
  );
}
