// Portland as the photograph shows it. Every pod stands where its neighborhood really is, so where
// it goes on the page is worked out from its latitude and longitude.
import type { Size } from '../../lib/useSize.ts';

/** The edges of the photograph, in degrees, and its shape. It is a Web Mercator image. */
const EDGE = { west: -122.98, east: -122.36, south: 45.405, north: 45.665 };
export const ASPECT = 3072 / 1839;

const HOODS: Record<string, readonly [latitude: number, longitude: number]> = {
  'pod-st-johns': [45.5903, -122.755],
  'pod-kenton': [45.583, -122.686],
  'pod-cully': [45.563, -122.601],
  'pod-alberta': [45.559, -122.6445],
  'pod-hollywood': [45.5352, -122.6215],
  'pod-montavilla': [45.52, -122.578],
  'pod-buckman': [45.5155, -122.648],
  'pod-foster-powell': [45.4925, -122.595],
  'pod-lents': [45.4795, -122.566],
  'pod-sellwood': [45.465, -122.652],
  'pod-downtown': [45.522, -122.677],
  'pod-nw': [45.538, -122.7035],
};

const north = (latitude: number) => Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360));

/** Where a pod is on the photograph, from 0 to 1 across and down. */
export function onPhoto(podId: string): { u: number; v: number } {
  const [latitude, longitude] = HOODS[podId] ?? HOODS['pod-downtown'];
  return {
    u: (longitude - EDGE.west) / (EDGE.east - EDGE.west),
    v: (north(EDGE.north) - north(latitude)) / (north(EDGE.north) - north(EDGE.south)),
  };
}

export interface Placed {
  /** Where the photograph goes and how wide it is, measured from the corner of the field. */
  left: number;
  top: number;
  width: number;
  /** Where it stops short of the edge of the page, so its own edge there should fade. */
  short: { sides: boolean; ends: boolean };
}

/** How far the page goes past the field on each side. The photograph has to reach all of it. */
export interface Around {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Room kept between the outermost pods and the edge of the field, for their names. */
const marginOf = ({ width }: Size) => (width < 520 ? { x: 36, y: 50 } : { x: 60, y: 70 });

const BOUNDS = Object.keys(HOODS)
  .map(onPhoto)
  .reduce(
    (box, { u, v }) => ({
      u0: Math.min(box.u0, u),
      u1: Math.max(box.u1, u),
      v0: Math.min(box.v0, v),
      v1: Math.max(box.v1, v),
    }),
    { u0: 1, u1: 0, v0: 1, v1: 0 },
  );

/** The photograph may be drawn this much larger than the pods need, to cover the page. */
const STRETCH = 1.06;

/** A gap smaller than this cannot be seen. */
const HAIR = 0.5;

/** Fits all twelve pods in the field, on a photograph that covers the page where the page allows. */
export function placePhoto(field: Size, around: Around): Placed {
  const margin = marginOf(field);
  const fits = Math.min(
    (field.width - margin.x * 2) / (BOUNDS.u1 - BOUNDS.u0),
    ((field.height - margin.y * 2) / (BOUNDS.v1 - BOUNDS.v0)) * ASPECT,
  );
  const [u, v] = [(BOUNDS.u0 + BOUNDS.u1) / 2, (BOUNDS.v0 + BOUNDS.v1) / 2];
  const [x, y] = [field.width / 2, field.height / 2];
  const covers = Math.max(
    (x + around.left) / u,
    (field.width - x + around.right) / (1 - u),
    ((y + around.top) / v) * ASPECT,
    ((field.height - y + around.bottom) / (1 - v)) * ASPECT,
  );
  const width = Math.max(fits, Math.min(covers, fits * STRETCH));
  const height = width / ASPECT;
  const [centred, top] = [x - u * width, y - v * height];
  // How far the photograph goes past the page on each side. Where it falls short on one side, it
  // moves over by what the other can spare, as far as the pods have room to go with it.
  const [west, east] = [-around.left - centred, centred + width - field.width - around.right];
  const moved = (short: number, spare: number) => Math.max(0, Math.min(-short, spare, margin.x / 2));
  const left = centred - moved(west, east) + moved(east, west);
  return {
    width,
    left,
    top,
    short: {
      sides: left > HAIR - around.left || left + width < field.width + around.right - HAIR,
      ends: top > HAIR - around.top || top + height < field.height + around.bottom - HAIR,
    },
  };
}

/** Pods with a neighbour close below them, whose names go above instead. */
export const NAMED_ABOVE: ReadonlySet<string> = new Set(
  ['alberta', 'cully', 'hollywood', 'montavilla', 'foster-powell', 'nw'].map((hood) => `pod-${hood}`),
);

export const spotOf = (podId: string, photo: Placed) => {
  const { u, v } = onPhoto(podId);
  return { x: photo.left + u * photo.width, y: photo.top + (v * photo.width) / ASPECT };
};
