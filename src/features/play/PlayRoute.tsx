// One experience, loaded when it is opened.
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { isPlayable, type PlayId } from './catalog.ts';

const load: Record<PlayId, () => Promise<{ default: ComponentType }>> = {
  'cooperation-builder': () => import('./cooperation/Cooperation.tsx'),
  'local-economy': () => import('./town/Town.tsx'),
  'blueprint-dna': () => import('./gifts/Gifts.tsx'),
  'value-distribution': () => import('./value/Value.tsx'),
};

const PLAYERS = Object.fromEntries(Object.entries(load).map(([id, get]) => [id, lazy(get)])) as Record<
  PlayId,
  LazyExoticComponent<ComponentType>
>;

/** Fetch all four ahead of time, so opening one does not wait on the network. */
export const fetchExperiences = () => Promise.all(Object.values(load).map((get) => get()));

export default function PlayRoute() {
  const { id } = useParams();
  if (!isPlayable(id)) return <Navigate to="/learn/play" replace />;
  const Player = PLAYERS[id];
  return <Player key={id} />;
}
