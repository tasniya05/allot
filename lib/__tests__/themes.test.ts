import { expect, test } from 'vitest';
import { themePacks } from '../themes';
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
