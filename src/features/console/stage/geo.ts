// Where things are on the stage. One unit is a tenth of the width of the Portland map, and the
// country is drawn at the same scale, so the camera can leave the city and find it again.
import { ASPECT, onPhoto } from '../../networks/city.ts';

export type Point = readonly [x: number, y: number, z: number];

export const CITY_WIDTH = 10;
export const CITY_DEPTH = CITY_WIDTH / ASPECT;

/** The edges of the Portland map and of the country, in degrees. Both are Web Mercator. */
const CITY = { west: -122.98, east: -122.36, north: 45.665 };
const COUNTRY = { west: -127.5, east: -65.5, north: 50.5, south: 23.5 };

const UNITS = CITY_WIDTH / (CITY.east - CITY.west);
const mercator = (latitude: number) =>
  (Math.log(Math.tan(Math.PI / 4 + (latitude * Math.PI) / 360)) * 180) / Math.PI;

/** A place by its latitude and longitude. */
export const placeAt = (latitude: number, longitude: number): Point => [
  (longitude - CITY.west) * UNITS - CITY_WIDTH / 2,
  0,
  (mercator(CITY.north) - mercator(latitude)) * UNITS - CITY_DEPTH / 2,
];

/** The corners of the photograph of the country: its far left, and its near right. */
export const COUNTRY_CORNERS = [
  placeAt(COUNTRY.north, COUNTRY.west),
  placeAt(COUNTRY.south, COUNTRY.east),
] as const;

export function podAt(podId: string): Point {
  const { u, v } = onPhoto(podId);
  return [(u - 0.5) * CITY_WIDTH, 0, (v - 0.5) * CITY_DEPTH];
}

/** The part of the city the twelve pods are in: its middle, and how far it reaches each way. */
export const HEART = { x: 0.24, z: 0.24, w: 2.35, d: 2.1 } as const;

/** Somewhere near a point, by turning a golden angle for each one, so no two are in the same spot. */
export function beside([x, y, z]: Point, nth: number, away: number): Point {
  const turn = nth * 2.39996;
  return [x + Math.cos(turn) * away, y, z + Math.sin(turn) * away];
}
