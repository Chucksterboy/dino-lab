import { herd } from './herd';
import { predators } from './predators';
import { raptors } from './raptors';
import type { IdleRig } from './types';

export const idleRigs: Record<string, IdleRig> = { ...herd, ...predators, ...raptors };
