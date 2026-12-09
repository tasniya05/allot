import AsyncStorage from '@react-native-async-storage/async-storage';
import { expect, test, vi } from 'vitest';

import { createSetupData, loadAllot } from '../allotStore';
import { makePet } from './fixtures';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: { getItem: vi.fn(), setItem: vi.fn() },
}));

test('migrates a saved pen without a check-in day to Sunday', async () => {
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
  expect(loaded?.settings).toMatchObject(data.settings);
  expect(loaded?.weekRecords[0]).toMatchObject(data.weekRecords[0]);
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(
    'allot:v1',
    expect.stringContaining('"checkInDay":"Sunday"'),
  );
});
