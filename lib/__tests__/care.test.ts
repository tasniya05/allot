import { describe, expect, test } from 'vitest';

import type { WeekRecord } from '../allotStore';
import {
  getLeads,
  getMood,
  getShares,
  getWeekStart,
  getWeekSummary,
  type CheckInDay,
} from '../care';
import { makeLog, makePet, weekStart, weekStartDate } from './fixtures';

describe('getWeekStart', () => {
  const boundaries: [CheckInDay, number][] = [
    ['Monday', 4],
    ['Tuesday', 5],
    ['Wednesday', 6],
    ['Thursday', 7],
    ['Friday', 8],
    ['Saturday', 9],
    ['Sunday', 10],
  ];
  test.each(boundaries)('closes the week on %s and starts a new one at midnight', (day, first) => {
    expect(getWeekStart(new Date(2025, 1, first - 1, 23, 59), day)).toEqual(
      new Date(2025, 1, first - 7),
    );
    expect(getWeekStart(new Date(2025, 1, first), day)).toEqual(new Date(2025, 1, first));
    expect(getWeekStart(new Date(2025, 1, first + 6, 23, 59), day)).toEqual(
      new Date(2025, 1, first),
    );
  });

  test('defaults to Monday through Sunday', () => {
    expect(getWeekStart(new Date(2025, 1, 9, 22))).toEqual(weekStart);
  });
});

describe('getShares', () => {
  test('gives three equal-paw pets equal shares without a lead', () => {
    const pets = ['lion', 'fox', 'owl'].map((id) => makePet(id));
    expect(getShares(pets, 15)).toEqual({ lion: 300, fox: 300, owl: 300 });
  });

  test('splits 15h into 7h 30m, 3h 45m, and 3h 45m with a four-paw lead', () => {
    const pets = [makePet('lion', { weight: 4 }), makePet('fox'), makePet('owl')];
    expect(getShares(pets, 15)).toEqual({ lion: 450, fox: 225, owl: 225 });
  });

  test('splits 15h into 6h 40m, 5h, and 3h 20m with four, three, and two paws', () => {
    const pets = [makePet('lion', { weight: 4 }), makePet('fox', { weight: 3 }), makePet('owl')];
    expect(getShares(pets, 15)).toEqual({ lion: 400, fox: 300, owl: 200 });
  });

  test('gives hibernating pets zero and divides the whole budget among active pets', () => {
    const pets = [
      makePet('lion'),
      makePet('fox'),
      makePet('owl', { status: 'hibernating', weight: 5 }),
    ];
    expect(getShares(pets, 15)).toEqual({ lion: 450, fox: 450, owl: 0 });
  });

  test.each([1, 15, 60])('allocates all %i hours even with fractional shares', (hours) => {
    const pets = [
      makePet('fox', { weight: 3 }),
      makePet('lion', { weight: 4 }),
      makePet('owl', { status: 'hibernating' }),
    ];
    const total = Object.values(getShares(pets, hours)).reduce((sum, share) => sum + share, 0);
    expect(total).toBeCloseTo(hours * 60, 10);
  });
});

const hoursIntoWeek = (hours: number) => new Date(weekStart.getTime() + hours * 3_600_000);

describe('getMood', () => {
  test.each([0, 6, 12 - 1 / 60])('is happy with no care at hour %s of the week', (hours) => {
    expect(getMood(0, 200, weekStart, hoursIntoWeek(hours))).toBe('happy');
  });

  test('starts expecting care after the first 12 hours', () => {
    expect(getMood(0, 200, weekStart, hoursIntoWeek(12))).toBe('hungry');
  });

  test.each([
    { minutes: 100, mood: 'happy' },
    { minutes: 90, mood: 'happy' },
    { minutes: 89, mood: 'okay' },
    { minutes: 50, mood: 'okay' },
    { minutes: 49, mood: 'hungry' },
  ])('is $mood with $minutes of 100 expected minutes at midweek', ({ minutes, mood }) => {
    expect(getMood(minutes, 200, weekStart, hoursIntoWeek(84))).toBe(mood);
  });

  test('caps expected care at the full share even two weeks later', () => {
    const later = hoursIntoWeek(336);
    expect(getMood(90, 100, weekStart, later)).toBe('happy');
    expect(getMood(89, 100, weekStart, later)).toBe('okay');
    expect(getMood(50, 100, weekStart, later)).toBe('okay');
  });
});

describe('getLeads', () => {
  const lion = makePet('lion', { weight: 4 });
  const fox = makePet('fox', { weight: 4 });
  const owl = makePet('owl', { weight: 2 });
  const resting = makePet('panda', { status: 'hibernating', weight: 5 });

  test('crowns only the awake pet with the most paws', () => {
    expect(getLeads([owl, resting, lion])).toEqual([lion]);
  });

  test('crowns every pet tied for the largest share when another share is smaller', () => {
    expect(getLeads([lion, owl, fox, resting])).toEqual([lion, fox]);
  });

  test('has no lead when all awake shares are equal, even above the default weight', () => {
    expect(getLeads([lion, fox, resting])).toEqual([]);
  });

  test('has no lead with one or no awake pets', () => {
    expect(getLeads([lion, resting])).toEqual([]);
    expect(getLeads([resting])).toEqual([]);
    expect(getLeads([])).toEqual([]);
  });

  test('updates the lead when a heavier pet wakes', () => {
    const awake = { ...resting, status: 'active' } as const;
    expect(getLeads([lion, owl, awake])).toEqual([awake]);
  });
});

describe('getWeekSummary', () => {
  const pets = [
    makePet('lion', { name: 'Ari' }),
    makePet('fox', { name: 'Juniper' }),
    makePet('owl'),
  ];
  const record: WeekRecord = {
    weekStartDate,
    weeklyHours: 15,
    plannedMinutes: { lion: 300, fox: 300, owl: 300 },
    checkInDone: false,
  };

  test('keeps each saved plan and all care given, even when care exceeds it', () => {
    const unequalPlan = { ...record, plannedMinutes: { lion: 450, fox: 225, owl: 225 } };
    const { entries } = getWeekSummary(unequalPlan, pets, [
      makeLog('fox', 600),
      makeLog('owl', 150),
    ]);
    expect(entries.map(({ planned }) => planned)).toEqual([450, 225, 225]);
    expect(entries.map(({ given }) => given)).toEqual([0, 600, 150]);
  });

  test('calls 314 of 900 minutes a light week and excludes logs from other weeks', () => {
    const logs = [makeLog('lion', 314), makeLog('fox', 400, new Date(2025, 1, 10))];
    const summary = getWeekSummary(record, pets, logs);
    expect(summary.message).toMatch(/^A light week\b/);
    expect(summary.entries.map(({ given }) => given)).toEqual([314, 0, 0]);
  });

  test('does not call exactly 35% a light week', () => {
    const summary = getWeekSummary(record, pets, [makeLog('lion', 315)]);
    expect(summary.message).not.toMatch(/^A light week\b/);
  });

  test('says Spot on when each pet is within 15% of its share, including the boundary', () => {
    const logs = [makeLog('lion', 255), makeLog('fox', 345), makeLog('owl', 300)];
    expect(getWeekSummary(record, pets, logs).message).toMatch(/^Spot on\b/);
  });

  test('names the non-lead pet that got the most care when a pet misses its share', () => {
    const logs = [makeLog('lion', 300), makeLog('fox', 346), makeLog('owl', 300)];
    const plan = { ...record, plannedMinutes: { lion: 450, fox: 225, owl: 225 } };
    expect(getWeekSummary(plan, pets, logs).message).toContain('Juniper got the most care');
    expect(getWeekSummary(record, pets, logs).message).not.toContain('got the most care');
  });
});
