import type { ThemePack } from './types';

export const plantsTheme = {
  id: 'plants',
  name: 'Plants',
  hasSpeech: true,
  kinds: {
    lion: { label: 'Sunflower' },
    fox: { label: 'Fern' },
    panda: { label: 'Bamboo' },
    sloth: { label: 'Succulent' },
    owl: { label: 'Bonsai' },
  },
  copy: {
    homeTitle: 'The allotment',
    logCare: 'Tend',
    portions: ['Quick check', 'Prune & tidy', 'Big session'],
    moods: { happy: 'Thriving', okay: 'Okay', hungry: 'Neglected' },
    hibernate: 'Rest',
    hibernated: 'Dormant',
    restLabel: 'Resting',
    wake: 'Resume tending',
    lead: 'Sunbeam',
    weightUnit: 'leaf',
    companion: 'plant',
    companions: 'plants',
    kind: 'Plant',
  },
} satisfies ThemePack;
