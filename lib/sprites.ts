import type { Animal } from '@/lib/allotStore';
import type { Mood } from '@/lib/care';

type SpriteKey = `${Animal}-${Mood | 'sleeping'}`;

// Put PNGs in assets/sprites/ and add a static entry for each pose, for example:
// 'fox-happy': require('../assets/sprites/fox-happy.png'),
export const petSprites: Partial<Record<SpriteKey, number>> = {};
