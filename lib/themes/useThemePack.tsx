import { createContext, use } from 'react';
import { themePacks } from './index';
import type { ThemePack } from './types';

export const ThemePackContext = createContext<ThemePack>(themePacks.pets);
export function useThemePack() {
  return use(ThemePackContext);
}
