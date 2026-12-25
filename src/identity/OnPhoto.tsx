// Words laid straight on the photograph. They measure what is behind them and turn white or ink to
// suit it, with a soft veil only where that is not enough. The tone is chosen when the photograph
// or the layout changes. The veil also follows as the page scrolls over the photograph.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { behind, keptPart, toneFor, veilFor, type Tone } from './legible.ts';
import { photograph } from './photograph.ts';

export function OnPhoto({ className, children }: { className: string; children: ReactNode }) {
  const words = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = words.current;
    if (!el) return;
    let tone: Tone = 'white';
    let frame = 0;

    const measure = (choose: boolean) => {
      const shown = photograph.get();
      if (!shown) return;
      const { image, tones } = shown;
      const colours = behind(
        tones,
        image.getBoundingClientRect(),
        keptPart(image),
        el.getBoundingClientRect(),
      );
      if (choose) tone = toneFor(colours);
      el.dataset.tone = tone;
      el.style.setProperty(
        '--veil',
        String(veilFor(tone === 'white' ? colours.lightest : colours.darkest, tone)),
      );
    };
    const choose = () => measure(true);
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => measure(false));
    };

    choose();
    const release = photograph.subscribe(choose);
    const watch = new ResizeObserver(choose);
    watch.observe(el);
    window.addEventListener('resize', choose);
    window.addEventListener('scroll', follow, { passive: true });
    return () => {
      release();
      watch.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', choose);
      window.removeEventListener('scroll', follow);
    };
  }, []);

  return (
    <div ref={words} className={`cc-on-photo ${className}`}>
      {children}
    </div>
  );
}
