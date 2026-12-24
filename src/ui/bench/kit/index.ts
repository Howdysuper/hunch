/**
 * kit/index.ts
 * What it does: makes any of the 26 parts that a machine can be made of, and passes on the few
 * small builders that other folders use.
 * Why it exists: someone can type a machine nobody has modeled, and it still gets real parts.
 *
 * Each recipe is a list of shapes from shapes.ts, grouped here by what the part does.
 */
import * as T from 'three';
import { fuse } from '../shapes';
import type { Look } from '../../../builder/lookFor';
import type { Recipes } from './details';
import { ELECTRICS } from './electrics';
import { ELECTRONICS } from './electronics';
import { MOTION } from './motion';
import { FLUIDS } from './fluids';
import { MAKING } from './making';
import { CLEANING } from './cleaning';

export { chip, knob, sticker } from './details';

const KIT: Recipes<Look> = {
  ...ELECTRICS,
  ...ELECTRONICS,
  ...MOTION,
  ...FLUIDS,
  ...MAKING,
  ...CLEANING,
};

export function makePart(look: Look): T.Group {
  const g = new T.Group();
  KIT[look](g);
  fuse(g);
  return g;
}
