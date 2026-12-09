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

test('ignores legacy lead flags in pets, queued plans, and saved weeks', async () => {
  const now = new Date(2025, 1, 5);
  const lion = makePet('lion');
  const fox = makePet('fox', { weight: 4 });
  const data = createSetupData(10, [lion, fox], now);
  const nextWeek = new Date(2025, 1, 10).toISOString();
  const savedWeek = { ...data.weekRecords[0], leadPetId: lion.id };
  vi.mocked(AsyncStorage.getItem).mockResolvedValue(
    JSON.stringify({
      ...data,
      pets: [
        { ...lion, weight: undefined, isLead: true },
        { ...fox, isLead: false },
      ],
      weekRecords: [savedWeek],
      nextWeekPlan: {
        weekStartDate: nextWeek,
        pets: [
          { ...lion, weight: 5, isLead: false },
          { ...fox, isLead: true },
        ],
      },
    }),
  );

  const loaded = await loadAllot(now);
  expect(loaded?.pets).toEqual([
    { ...lion, plantName: '' },
    { ...fox, plantName: '' },
  ]);
  expect(loaded?.nextWeekPlan?.pets).toEqual([
    { ...lion, weight: 5, plantName: '' },
    { ...fox, plantName: '' },
  ]);
  expect(loaded?.weekRecords[0]).not.toHaveProperty('leadPetId');
  const saved = vi.mocked(AsyncStorage.setItem).mock.lastCall?.[1];
  expect(saved).toEqual(expect.any(String));
  expect(saved).not.toContain('isLead');
  expect(saved).not.toContain('leadPetId');
});

test('keeps pet and plant names separate through a reload', async () => {
  const now = new Date(2025, 1, 5);
  const pet = makePet('lion', { name: 'Leo', plantName: 'Sunny' });
  const legacy = makePet('fox', { name: 'Pip' });
  const data = createSetupData(10, [pet, legacy], now, 'plants');
  vi.mocked(AsyncStorage.getItem).mockResolvedValue(JSON.stringify(data));

  const loaded = await loadAllot(now);
  expect(loaded?.pets).toEqual([pet, { ...legacy, plantName: '' }]);
  const saved = vi.mocked(AsyncStorage.setItem).mock.lastCall?.[1];
  expect(saved).toContain('"plantName":"Sunny"');
  expect(saved).toContain('"plantName":""');
});

test('loads graduated companions alongside legacy active and napping companions', async () => {
  const now = new Date(2025, 1, 5);
  const graduated = makePet('lion', { status: 'graduated', graduatedAt: now.toISOString() });
  const awake = makePet('fox');
  const napping = makePet('owl', { status: 'hibernating' });
  const data = createSetupData(10, [graduated, awake, napping], now);
  vi.mocked(AsyncStorage.getItem).mockResolvedValue(JSON.stringify(data));

  const loaded = await loadAllot(now);
  expect(loaded?.pets).toEqual(
    [graduated, awake, napping].map((pet) => ({ ...pet, plantName: '' })),
  );
  expect(loaded?.weekRecords[0].plannedMinutes).toEqual({ fox: 600, owl: 0 });
});
