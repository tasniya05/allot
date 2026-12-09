import { expect, test } from 'vitest';
import { pickSpeech, plantMoodSpeech, plantSpeech } from '../petSpeech';
import { formatWeightUnit, getDisplayName, themePacks } from '../themes';
import { suggestIcon } from '../themes/minimal';
import { companionKinds } from '../themes/types';

for (const [id, pack] of Object.entries(themePacks)) {
  test(`${id} defines every companion kind and copy key`, () => {
    expect(pack.id).toBe(id);
    expect(pack.name.trim()).not.toBe('');
    expect(typeof pack.hasSpeech).toBe('boolean');
    for (const kind of companionKinds) expect(pack.kinds[kind].label.trim()).not.toBe('');
    for (const key of [
      'homeTitle',
      'logCare',
      'hibernate',
      'hibernated',
      'wake',
      'lead',
      'weightUnit',
      'companion',
      'companions',
      'kind',
    ] as const) {
      expect(pack.copy[key].trim()).not.toBe('');
    }
    for (const mood of ['happy', 'okay', 'hungry'] as const)
      expect(pack.copy.moods[mood].trim()).not.toBe('');
    expect(pack.copy.portions).toHaveLength(3);
    for (const label of pack.copy.portions) expect(label.trim()).not.toBe('');
  });
}

test('Plants keeps the five companion IDs and uses allotment wording', () => {
  const { copy, kinds, hasSpeech } = themePacks.plants;
  expect(companionKinds.map((kind) => kinds[kind].label)).toEqual([
    'Sunflower',
    'Fern',
    'Bamboo',
    'Succulent',
    'Bonsai',
  ]);
  expect(hasSpeech).toBe(true);
  expect(copy).toMatchObject({
    homeTitle: 'The allotment',
    logCare: 'Tend',
    lead: 'Sunbeam',
    hibernated: 'Dormant',
    restLabel: 'Resting',
    portions: ['Quick check', 'Prune & tidy', 'Big session'],
    moods: { happy: 'Thriving', okay: 'Okay', hungry: 'Neglected' },
  });
  expect(formatWeightUnit(copy.weightUnit, 2)).toBe('leaves');
});

test('Plants use species lines when active and shared lines when neglected or dormant', () => {
  for (const kind of companionKinds) {
    expect(plantMoodSpeech(kind, 'happy', false)).toBe(plantSpeech[kind]);
    expect(plantMoodSpeech(kind, 'okay', false)).toBe(plantSpeech[kind]);
    const needsCare = plantMoodSpeech(kind, 'hungry', false);
    expect(pickSpeech(needsCare, 0)).toBe('Could use some tending 🌱');
    expect(pickSpeech(needsCare, 0.99)).toBe('Miss you, sprout!');
    expect(pickSpeech(plantMoodSpeech(kind, 'hungry', true))).toBe('Resting my roots… 💤');
  }
});

test.each([
  ['Uni exams', 'Learning', 'book'],
  ['Mock interview', 'Work', 'briefcase'],
  ['LeetCode', 'Projects', 'code'],
  ['Finish the build', 'Side project', 'laptop'],
  ['Saturday run', 'Health', 'dumbbell'],
  ['Sanity', 'Self-care', 'bed'],
  ['Pip', 'Family and friends', 'users'],
  ['Nook', 'Budget', 'wallet'],
  ['Sketchbook', 'Drawing', 'palette'],
  ['Doodle', 'Music practice', 'music'],
  ['Weekend books', '', 'notebook'],
  ['Artwork', '', 'sparkles'],
  ['', '', 'sparkles'],
])('suggests a relevant icon for %s / %s', (name, lifeArea, icon) => {
  expect(suggestIcon(name, lifeArea)).toBe(icon);
});

test('uses independent theme names and the life area in Minimal', () => {
  const pet = {
    name: 'Leo',
    plantName: 'Sunny',
    lifeArea: 'Career / applications',
    animal: 'lion',
  } as const;
  expect(getDisplayName(pet, 'plants')).toBe('Sunny');
  expect(getDisplayName(pet, 'minimal')).toBe('Career / applications');
  expect(getDisplayName(pet, 'pets')).toBe('Leo');
});

test.each([
  ['lion', 'Sunflower'],
  ['fox', 'Fern'],
  ['panda', 'Bamboo'],
  ['sloth', 'Succulent'],
  ['owl', 'Bonsai'],
] as const)('uses the plant type for an unnamed %s', (animal, type) => {
  const pet = { name: 'Leo', lifeArea: 'Career', animal };
  expect(getDisplayName(pet, 'plants')).toBe(type);
  expect(getDisplayName({ ...pet, plantName: '' }, 'plants')).toBe(type);
  expect(getDisplayName({ ...pet, plantName: '  ' }, 'plants')).toBe(type);
});
