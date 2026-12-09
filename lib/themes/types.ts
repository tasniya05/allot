import type { Animal } from '../allotStore';

export type AppearancePreference = 'system' | 'light' | 'dark';
export type CompanionTheme = 'pets' | 'plants' | 'minimal';
export const companionKinds = [
  'lion',
  'fox',
  'panda',
  'sloth',
  'owl',
] as const satisfies readonly Animal[];
export interface ThemePack {
  id: CompanionTheme;
  name: string;
  kinds: Record<Animal, { label: string }>;
  copy: {
    homeTitle: string;
    logCare: string;
    portions: readonly [string, string, string];
    moods: { happy: string; okay: string; hungry: string };
    hibernate: string;
    hibernated: string;
    restLabel?: string;
    wake: string;
    lead: string;
    weightUnit: string;
    companion: string;
    companions: string;
    kind: string;
  };
  hasSpeech: boolean;
}
