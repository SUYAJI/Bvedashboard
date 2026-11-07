// Progress through listening sessions and the guided journey, kept in this
// browser so a visitor can leave and come back. Separate from the simulation's
// own save: listening never changes the world.

import { useEffect, useState } from 'react';

const KEY = 'bluevoice.progress.v1';

export interface ChapterProgress {
  at?: string;
  heard: string[];
  answers: Record<string, string>;
  finished?: boolean;
}

export interface JourneyProgress {
  step: number;
  choice?: string;
  done: number[];
}

export interface Progress {
  chapters: Record<string, ChapterProgress>;
  journeys: Record<string, JourneyProgress>;
}

const empty = (): Progress => ({ chapters: {}, journeys: {} });

export function readProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const p = JSON.parse(raw) as Partial<Progress>;
    return { chapters: p.chapters ?? {}, journeys: p.journeys ?? {} };
  } catch {
    return empty();
  }
}

const listeners = new Set<() => void>();

export function writeProgress(update: (p: Progress) => Progress) {
  const next = update(readProgress());
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be unavailable (private modes, embedded previews). Progress then lasts for this visit only.
  }
  memory = next;
  listeners.forEach((l) => l());
}

let memory: Progress | null = null;

export function useProgress(): Progress {
  const [p, setP] = useState<Progress>(() => memory ?? readProgress());
  useEffect(() => {
    const on = () => setP(memory ?? readProgress());
    listeners.add(on);
    window.addEventListener('storage', on);
    return () => {
      listeners.delete(on);
      window.removeEventListener('storage', on);
    };
  }, []);
  return p;
}

export function chapterProgress(p: Progress, id: string): ChapterProgress {
  return p.chapters[id] ?? { heard: [], answers: {} };
}

export function setChapter(id: string, f: (c: ChapterProgress) => ChapterProgress) {
  writeProgress((p) => ({ ...p, chapters: { ...p.chapters, [id]: f(chapterProgress(p, id)) } }));
}

export function journeyProgress(p: Progress, id: string): JourneyProgress {
  return p.journeys[id] ?? { step: 0, done: [] };
}

export function setJourney(id: string, f: (j: JourneyProgress) => JourneyProgress) {
  writeProgress((p) => ({ ...p, journeys: { ...p.journeys, [id]: f(journeyProgress(p, id)) } }));
}
