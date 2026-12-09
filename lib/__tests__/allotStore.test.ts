import AsyncStorage from '@react-native-async-storage/async-storage';
import { expect, test, vi } from 'vitest';

import { createSetupData, loadAllot } from '../allotStore';
import { makePet } from './fixtures';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: vi.fn(), setItem: vi.fn() },
}));

test('migrates a saved pen without preferences or a check-in day', async () => {
  const now = new Date(2025, 1, 5);
  const data = createSetupData(10, [makePet('fox')], now);
  vi.mocked(AsyncStorage.getItem).mockResolvedValue(
    JSON.stringify({
      ...data,
      settings: {
        weeklyHours: data.settings.weeklyHours,
        weekStartDate: data.settings.weekStartDate,
      },
    }),
  );

  const loaded = await loadAllot(now);
  expect(loaded?.settings).toMatchObject({
    ...data.settings,
    appearance: 'system',
    companionTheme: 'pets',
  });
  expect(loaded?.pets[0].icon).toBeUndefined();
  expect(loaded?.weekRecords[0]).toMatchObject(data.weekRecords[0]);
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'allot:v1',
    expect.stringContaining('"checkInDay":"Sunday"'),
  );
  const saved = vi.mocked(AsyncStorage.setItem).mock.lastCall?.[1] ?? '{}';
  expect(JSON.parse(saved)).toMatchObject({
    settings: { appearance: 'system', companionTheme: 'pets' },
  });
});

test('keeps the welcome theme and a saved icon on reload', async () => {
  const now = new Date(2025, 1, 5);
  const data = createSetupData(10, [{ ...makePet('fox'), icon: 'book' }], now, 'minimal');
  data.settings.appearance = 'dark';
  vi.mocked(AsyncStorage.getItem).mockResolvedValue(JSON.stringify(data));
  const loaded = await loadAllot(now);
  expect(loaded?.settings).toMatchObject({ appearance: 'dark', companionTheme: 'minimal' });
  expect(loaded?.pets[0]).toMatchObject({ icon: 'book' });
});
