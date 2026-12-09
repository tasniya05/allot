import type { PetIdentity } from './allotStore';
import { themePacks } from './themes';
import type { CompanionTheme } from './themes/types';

export const COMPANION_NAME_LIMIT = 24;
export const LIFE_AREA_LIMIT = 40;

export function validateCompanionFields(name: string, lifeArea: string, theme: CompanionTheme) {
  return {
    nameInvalid: theme === 'pets' && !name.trim(),
    areaInvalid: !lifeArea.trim(),
  };
}

export function getNewCompanionNames(
  name: string,
  animal: PetIdentity['animal'],
  theme: CompanionTheme,
): Pick<PetIdentity, 'name' | 'plantName'> {
  return {
    name: theme === 'pets' ? name.trim() : themePacks.pets.kinds[animal].label,
    plantName: theme === 'plants' ? name.trim() : '',
  };
}
