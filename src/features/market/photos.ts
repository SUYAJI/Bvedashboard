// The photograph that stands for a thing somebody gives, lends, does or asks for, found from the
// words the engine files it under.
import bench from './media/bench.webp';
import bike from './media/bike.webp';
import books from './media/books.webp';
import carpentry from './media/carpentry.webp';
import childcare from './media/childcare.webp';
import desk from './media/desk.webp';
import electrical from './media/electrical.webp';
import furniture from './media/furniture.webp';
import hall from './media/hall.webp';
import instrument from './media/instrument.webp';
import massage from './media/massage.webp';
import mending from './media/mending.webp';
import mentor from './media/mentor.webp';
import music from './media/music.webp';
import paint from './media/paint.webp';
import parts from './media/parts.webp';
import road from './media/road.webp';
import room from './media/room.webp';
import seat from './media/seat.webp';
import starts from './media/starts.webp';
import talk from './media/talk.webp';
import tea from './media/tea.webp';
import tools from './media/tools.webp';
import trailer from './media/trailer.webp';
import truck from './media/truck.webp';
import vegetables from './media/vegetables.webp';

/** Most telling first: a truck says more than driving does, and childcare more than care. */
const PHOTOS: Record<string, string> = {
  // Things
  produce: vegetables,
  vegetables,
  plants: starts,
  tools,
  parts,
  paint,
  furniture,
  instruments: instrument,
  supplies: books,
  staples: seat,
  kitchenware: seat,
  lumber: carpentry,
  bedding: room,
  // Work
  childcare,
  carpentry,
  building: carpentry,
  electrical,
  plumbing: parts,
  bikes: bike,
  sewing: mending,
  textiles: mending,
  painting: paint,
  truck,
  hauling: truck,
  driving: road,
  rides: road,
  web: desk,
  data: desk,
  tech: desk,
  music,
  guitar: music,
  piano: instrument,
  translation: talk,
  languages: talk,
  massage,
  nursing: tea,
  care: tea,
  // Rooms
  room,
  housing: room,
  hall,
  space: hall,
  cooking: seat,
  kitchen: seat,
  gardening: starts,
  // Everything else people do together
  teaching: talk,
  repair: bench,
  organizing: hall,
  hosting: hall,
};

/** What a place offers has a photograph of its own, by the place and the name of the offer. */
const AT_PLACES: Record<string, string> = {
  'pj-open-kitchen-montavilla': seat,
  'pj-haus-cully': bench,
  'pj-lents-tool-library': trailer,
  'pj-repair-cafe-stjohns': mentor,
  'pj-alberta-music-lab': music,
  'pj-bridgetown-rides': road,
};

export const photoFor = (about: readonly string[]): string =>
  PHOTOS[Object.keys(PHOTOS).find((word) => about.includes(word)) ?? 'organizing'];

export const photoAt = (projectId: string, title: string): string =>
  AT_PLACES[projectId] ?? (/furniture/i.test(title) ? furniture : tools);
