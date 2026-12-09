import type { ThemePack } from './types';

export const companionIcons = [
  'book',
  'graduation-cap',
  'briefcase',
  'code',
  'terminal',
  'laptop',
  'brain',
  'pen',
  'notebook',
  'dumbbell',
  'heart',
  'bed',
  'coffee',
  'music',
  'palette',
  'camera',
  'gamepad',
  'utensils',
  'home',
  'users',
  'wallet',
  'plane',
  'globe',
  'leaf',
  'sun',
  'moon',
  'trophy',
  'star',
  'target',
  'sparkles',
] as const;
export type CompanionIcon = (typeof companionIcons)[number];

const keywordIcons: readonly [RegExp, CompanionIcon][] = [
  [/\b(uni|university|college|study|studying|degree|exams?|modules?|school)\b/i, 'book'],
  [/\b(career|jobs?|applications?|cv|résumé|resume|interviews?|work)\b/i, 'briefcase'],
  [/\b(leetcode|coding|code|dsa|programming)\b/i, 'code'],
  [/\b(gym|runs?|running|fitness|health|workouts?|exercise)\b/i, 'dumbbell'],
  [/\b(rest|sanity|sleep|self[\s-]+care)\b/i, 'bed'],
  [/\b(family|friends?)\b/i, 'users'],
  [/\b(money|budgets?|budgeting|finance)\b/i, 'wallet'],
  [/\b(art|draw|drawing|painting)\b/i, 'palette'],
  [/\b(music|piano|guitar)\b/i, 'music'],
  [/\b(read|reading|books?)\b/i, 'notebook'],
  [/\b(projects?|build|building)\b/i, 'laptop'],
];

export function suggestIcon(name: string, lifeArea: string): CompanionIcon {
  return (
    keywordIcons.find(([pattern]) => pattern.test(name))?.[1] ??
    keywordIcons.find(([pattern]) => pattern.test(lifeArea))?.[1] ??
    'sparkles'
  );
}

export const minimalTheme = {
  id: 'minimal',
  name: 'Minimal',
  hasSpeech: false,
  kinds: {
    lion: { label: 'Amber' },
    fox: { label: 'Coral' },
    panda: { label: 'Plum' },
    sloth: { label: 'Clay' },
    owl: { label: 'Lilac' },
  },
  copy: {
    homeTitle: 'Your focus',
    logCare: 'Log care',
    portions: ['Short', 'Medium', 'Long'],
    moods: { happy: 'On track', okay: 'Behind', hungry: 'Far behind' },
    hibernate: 'Pause',
    hibernated: 'Paused',
    wake: 'Resume',
    lead: 'Priority',
    weightUnit: 'point',
    companion: 'area',
    companions: 'areas',
    kind: 'Color',
  },
} satisfies ThemePack;
