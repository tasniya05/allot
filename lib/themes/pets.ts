import type { ThemePack } from './types';

export const petsTheme = {
  id: 'pets',
  name: 'Pets',
  hasSpeech: true,
  kinds: {
    lion: { label: 'Lion' },
    fox: { label: 'Fox' },
    panda: { label: 'Panda' },
    sloth: { label: 'Sloth' },
    owl: { label: 'Owl' },
  },
  copy: {
    homeTitle: 'Your pen',
    logCare: 'Feed',
    portions: ['Snack', 'Meal', 'Feast'],
    moods: { happy: 'Happy', okay: 'Okay', hungry: 'Hungry' },
    hibernate: 'Hibernate',
    hibernated: 'Sleeping',
    wake: 'Wake up',
    lead: 'Lead',
    weightUnit: 'paw',
    companion: 'pet',
    companions: 'pets',
    kind: 'Animal',
  },
} satisfies ThemePack;
