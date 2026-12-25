// Turns what a member types into something the engine can match: a have becomes an offer and a
// want becomes a request, filed under the kind of help its words point to.
import type { Category, PostAction } from '../sim/types.ts';

interface Subject {
  category: Category;
  tags: string[];
  words: string[];
}

const SUBJECTS: Subject[] = [
  {
    category: 'mobility',
    tags: ['driving', 'truck', 'hauling'],
    words: ['truck', 'haul', 'van', 'trailer', 'moving'],
  },
  { category: 'mobility', tags: ['driving'], words: ['ride', 'drive', 'driving', 'car', 'lift'] },
  { category: 'care', tags: ['childcare', 'care'], words: ['child', 'kid', 'babysit', 'daycare'] },
  {
    category: 'food',
    tags: ['kitchen', 'cooking'],
    words: ['cook', 'kitchen', 'meal', 'bake', 'soup', 'dinner'],
  },
  {
    category: 'food',
    tags: ['produce', 'vegetables'],
    words: ['produce', 'vegetable', 'garden', 'harvest', 'grow'],
  },
  {
    category: 'repair',
    tags: ['carpentry', 'building'],
    words: ['carpent', 'build', 'wood', 'porch', 'shelv'],
  },
  { category: 'repair', tags: ['electrical', 'trades'], words: ['electric', 'wiring', 'wire', 'outlet'] },
  { category: 'repair', tags: ['bikes', 'repair'], words: ['bike', 'bicycle'] },
  { category: 'repair', tags: ['sewing', 'repair', 'textiles'], words: ['sew', 'mend', 'alter'] },
  { category: 'repair', tags: ['tools'], words: ['tool', 'ladder', 'drill'] },
  {
    category: 'tech',
    tags: ['web', 'data', 'tech'],
    words: ['web', 'site', 'data', 'code', 'spreadsheet', 'computer', 'design'],
  },
  { category: 'arts', tags: ['music', 'teaching'], words: ['music', 'guitar', 'piano', 'drum', 'sing'] },
  {
    category: 'learning',
    tags: ['translation', 'languages'],
    words: ['translat', 'spanish', 'language', 'interpret'],
  },
  { category: 'learning', tags: ['teaching'], words: ['teach', 'tutor', 'class', 'lesson', 'homework'] },
  { category: 'housing', tags: ['room', 'housing'], words: ['room', 'housing', 'place to stay', 'rent'] },
  { category: 'wellness', tags: ['massage', 'wellness'], words: ['massage', 'bodywork'] },
  {
    category: 'care',
    tags: ['first-aid', 'nursing', 'care'],
    words: ['nurse', 'elder', 'first aid', 'care'],
  },
];

const GENERAL: Subject = { category: 'organizing', tags: ['organizing', 'hosting'], words: [] };

/** The subject whose words begin the most words of a line. Nothing recognised is filed as organizing. */
export function subjectOf(text: string): Pick<Subject, 'category' | 'tags'> & { known: boolean } {
  const said = text.toLowerCase();
  let best = GENERAL;
  let hits = 0;
  for (const subject of SUBJECTS) {
    const n = subject.words.filter((word) => new RegExp(`\\b${word}`).test(said)).length;
    if (n > hits) [best, hits] = [subject, n];
  }
  return { category: best.category, tags: best.tags, known: hits > 0 };
}

/** An offer or a request of two hours, in the member's own words. */
export function postFrom(kind: 'offer' | 'need', text: string): PostAction {
  const title = text.trim().replace(/\s+/g, ' ').slice(0, 120);
  const { category, tags } = subjectOf(title);
  return { type: 'post', kind, resource: 'skill', category, tags, title, quantity: 2, unit: 'hours' };
}
