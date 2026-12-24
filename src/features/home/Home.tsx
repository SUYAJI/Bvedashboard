// The member's home, in daylight. They arrive as someone already in a pod, mid-cycle: Blue has
// things waiting, tonight's session is live, a bucket is filling, and people nearby are offering
// and asking. Everything is glass over one morning photograph.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { daypart, GREETING } from '../../identity/daylight.ts';
import { Ground } from '../../identity/Ground.tsx';
import { TopBar } from '../../identity/TopBar.tsx';
import { useReducedMotion } from '../../lib/useReducedMotion.ts';
import { Bucket } from '../fund/Bucket.tsx';
import { LiveBar } from '../studio/LiveBar.tsx';
import { BlueTalk } from './BlueTalk.tsx';
import { CYCLE } from './data.ts';
import { Lineup } from './Lineup.tsx';
import { LiveCard } from './LiveCard.tsx';
import { Stream } from './Stream.tsx';
import './home.css';

gsap.registerPlugin(SplitText);

const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'long' });

export default function Home() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    document.title = 'CACOON';
  }, []);

  // Arrival: the greeting rises word by word, then the glass settles in behind it.
  useEffect(() => {
    if (reduced || !root.current) return;
    const scope = gsap.context(() => {
      const words = new SplitText('.hm-greet h1', { type: 'words' });
      gsap.from(words.words, { yPercent: 60, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.09 });
      gsap.from('.cc-live, .hm-greet p, .hm-grid > *, .hu', {
        y: 22,
        opacity: 0,
        duration: 0.8,
        ease: 'power2.out',
        stagger: 0.07,
        delay: 0.25,
        clearProps: 'transform,opacity',
      });
    }, root);
    return () => scope.revert();
  }, [reduced]);

  return (
    <div className="cc cc-day hm" ref={root}>
      <Ground />
      <TopBar tone="day" current="home" />
      <LiveBar tone="day" />
      <main className="hm-body" id="main-content">
        <div className="hm-greet">
          <h1>{GREETING[daypart(new Date().getHours())]}</h1>
          <p>
            {WEEKDAY.format(new Date())}, day {CYCLE.day} of {CYCLE.length} in Montavilla.
          </p>
        </div>
        <div className="hm-grid">
          <BlueTalk />
          <LiveCard />
          <div className="hm-fund cc-glass-day">
            <Bucket />
          </div>
          <Stream />
        </div>
        <Lineup />
      </main>
    </div>
  );
}
