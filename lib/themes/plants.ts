import type { ThemePack } from './types';

export const plantsTheme = {
  id: 'plants',
  name: 'Plants',
  hasSpeech: false,
  kinds: {
    lion: { label: 'Sunflower' },
    fox: { label: 'Tulip' },
    panda: { label: 'Fern' },
    sloth: { label: 'Cactus' },
    owl: { label: 'Sprout' },
  },
  copy: {
    homeTitle: 'Your garden',
    logCare: 'Water',
    portions: ['Sip', 'Watering', 'Soak'],
    moods: { happy: 'Thriving', okay: 'Doing okay', hungry: 'Needs water' },
    hibernate: 'Pause',
    hibernated: 'Dormant',
    wake: 'Resume care',
    lead: 'Lead',
    weightUnit: 'leaf',
    companion: 'plant',
    companions: 'plants',
    kind: 'Plant',
  },
} satisfies ThemePack;
