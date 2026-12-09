import { minimalTheme } from './minimal';
import { petsTheme } from './pets';
import { plantsTheme } from './plants';
import type { CompanionTheme, ThemePack } from './types';

export const themePacks = {
  pets: petsTheme,
  plants: plantsTheme,
  minimal: minimalTheme,
} satisfies Record<CompanionTheme, ThemePack>;

export function companionLimitMessage(copy: ThemePack['copy']) {
  return `Your hands are full. ${copy.hibernate} ${copy.companion === 'area' ? 'an' : 'a'} ${copy.companion} to make room.`;
}

export function formatWeightUnit(unit: string, count: number) {
  return count === 1 ? unit : unit === 'leaf' ? 'leaves' : `${unit}s`;
}
