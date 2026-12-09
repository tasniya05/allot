import type { PetIdentity } from '../allotStore';
import { minimalTheme } from './minimal';
import { petsTheme } from './pets';
import { plantsTheme } from './plants';
import type { CompanionTheme, ThemePack } from './types';

export const themePacks = {
  pets: petsTheme,
  plants: plantsTheme,
  minimal: minimalTheme,
} satisfies Record<CompanionTheme, ThemePack>;

export function getDisplayName(pet: PetIdentity, theme: CompanionTheme): string {
  if (theme === 'minimal') return pet.lifeArea;
  if (theme === 'plants') return pet.plantName?.trim() || themePacks.plants.kinds[pet.animal].label;
  return pet.name;
}

export function companionLimitMessage(copy: ThemePack['copy']) {
  return `Your hands are full. ${copy.hibernate} ${copy.companion === 'area' ? 'an' : 'a'} ${copy.companion} to make room.`;
}

export function formatWeightUnit(unit: string, count: number) {
  return count === 1 ? unit : unit === 'leaf' ? 'leaves' : `${unit}s`;
}
