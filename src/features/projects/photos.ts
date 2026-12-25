// Two photographs of each place: one the size of the window, and one cropped tall for the street.
import alberta from './media/alberta-music-lab.webp';
import albertaTall from './media/alberta-music-lab-panel.webp';
import bridgetown from './media/bridgetown-rides.webp';
import bridgetownTall from './media/bridgetown-rides-panel.webp';
import foster from './media/foster-childcare.webp';
import fosterTall from './media/foster-childcare-panel.webp';
import cully from './media/haus-cully.webp';
import cullyTall from './media/haus-cully-panel.webp';
import kenton from './media/haus-kenton.webp';
import kentonTall from './media/haus-kenton-panel.webp';
import trust from './media/kenton-land-trust.webp';
import trustTall from './media/kenton-land-trust-panel.webp';
import lents from './media/lents-tool-library.webp';
import lentsTall from './media/lents-tool-library-panel.webp';
import kitchen from './media/open-kitchen-montavilla.webp';
import kitchenTall from './media/open-kitchen-montavilla-panel.webp';
import repair from './media/repair-cafe-stjohns.webp';
import repairTall from './media/repair-cafe-stjohns-panel.webp';
import riverbank from './media/sellwood-riverbank.webp';
import riverbankTall from './media/sellwood-riverbank-panel.webp';
import storehouse from './media/storehouse.webp';
import storehouseTall from './media/storehouse-panel.webp';

interface Photos {
  wide: string;
  tall: string;
  /** The point to keep in view when the window is another shape, across and down. */
  focus: readonly [number, number];
}

const PLACES: Record<string, Photos> = {
  'pj-open-kitchen-montavilla': { wide: kitchen, tall: kitchenTall, focus: [0.68, 0.6] },
  'pj-haus-cully': { wide: cully, tall: cullyTall, focus: [0.55, 0.45] },
  'pj-haus-kenton': { wide: kenton, tall: kentonTall, focus: [0.4, 0.5] },
  'pj-storehouse': { wide: storehouse, tall: storehouseTall, focus: [0.6, 0.5] },
  'pj-lents-tool-library': { wide: lents, tall: lentsTall, focus: [0.5, 0.45] },
  'pj-repair-cafe-stjohns': { wide: repair, tall: repairTall, focus: [0.45, 0.5] },
  'pj-alberta-music-lab': { wide: alberta, tall: albertaTall, focus: [0.5, 0.5] },
  'pj-foster-childcare': { wide: foster, tall: fosterTall, focus: [0.5, 0.6] },
  'pj-sellwood-riverbank': { wide: riverbank, tall: riverbankTall, focus: [0.5, 0.45] },
  'pj-kenton-land-trust': { wide: trust, tall: trustTall, focus: [0.4, 0.65] },
  'pj-bridgetown-rides': { wide: bridgetown, tall: bridgetownTall, focus: [0.5, 0.7] },
};

/** Two places can grow out of others late in the cycle, and stand in the kind of room they are. */
const GROWN: Record<string, string> = {
  'pj-open-kitchen-lents': 'pj-open-kitchen-montavilla',
  'pj-haus-sellwood': 'pj-haus-cully',
};

export const photosOf = (projectId: string): Photos =>
  PLACES[projectId] ?? PLACES[GROWN[projectId]] ?? PLACES['pj-storehouse'];
