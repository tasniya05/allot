import { describe, expect, test } from 'vitest';

import type { WeekRecord } from '../allotStore';
import {
  chooseLead,
  findPetAboveLead,
  getMood,
  getShares,
  getWeekStart,
  getWeekSummary,
  type CheckInDay,
  promotePet,
  setNoLead,
  withNewPet,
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
    const pets = [makePet('lion', { isLead: true, weight: 4 }), makePet('fox'), makePet('owl')];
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
      makePet('lion', { isLead: true, weight: 4 }),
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

describe('withNewPet', () => {
  test('shrinks each existing active pet’s share with a typical lead', () => {
    const pets = [makePet('lion', { isLead: true, weight: 4 }), makePet('fox')];
    const newcomer = makePet('owl');
    const before = getShares(pets, 15);
    const after = getShares(withNewPet(pets, newcomer), 15);
    expect(after[newcomer.id]).toBe(225);
    for (const pet of pets) expect(after[pet.id]).toBeLessThan(before[pet.id]);
  });

  // With four one-paw pets, bumping the lead to match a two-paw newcomer increases its share.
  test.fails('shrinks the share of a one-paw lead when a two-paw pet joins', () => {
    const pets = [
      makePet('lion', { isLead: true, weight: 1 }),
      makePet('fox', { weight: 1 }),
      makePet('panda', { weight: 1 }),
      makePet('sloth', { weight: 1 }),
    ];
    const after = getShares(withNewPet(pets, makePet('owl')), 15);
    expect(after.lion).toBeLessThan(getShares(pets, 15).lion);
  });
});

describe('promotePet', () => {
  test.each([
    { weight: 2, promotedWeight: 3 },
    { weight: 4, promotedWeight: 5 },
    { weight: 5, promotedWeight: 5 },
  ] as const)(
    'promotes a $weight-paw pet to $promotedWeight paws and clears the old lead',
    ({ weight, promotedWeight }) => {
      const oldLead = makePet('lion', { isLead: true, weight: 2 });
      const candidate = makePet('fox', { weight });
      expect(promotePet([oldLead, candidate], candidate.id, weight)).toEqual([
        { ...oldLead, isLead: false },
        { ...candidate, isLead: true, weight: promotedWeight },
      ]);
    },
  );
});

describe('chooseLead and setNoLead', () => {
  const pip = makePet('fox', { name: 'Pip', weight: 5, isLead: true });
  const leo = makePet('lion', { name: 'Leo', weight: 3 });
  const owl = makePet('owl', { status: 'hibernating', weight: 5 });
  const panda = makePet('panda', { weight: 1 });
  const pets = [pip, leo, owl, panda];

  test('keeps the new lead’s paws and caps only heavier awake pets', () => {
    const next = chooseLead(pets, leo.id);
    expect(next).toEqual([
      { ...pip, weight: 3, isLead: false },
      { ...leo, isLead: true },
      owl,
      panda,
    ]);
    expect(findPetAboveLead(next)).toBeUndefined();
    expect(pets[0].weight).toBe(5);
  });

  test.each(['owl', 'missing'])('does not choose %s as lead', (id) => {
    expect(chooseLead(pets, id)).toEqual(pets);
  });

  test('clears the lead and divides care equally among awake pets without changing sleeping paws', () => {
    const next = setNoLead(pets);
    expect(next.map(({ weight, isLead }) => [weight, isLead])).toEqual([
      [2, false],
      [2, false],
      [5, false],
      [2, false],
    ]);
    expect(getShares(next, 15)).toEqual({ fox: 300, lion: 300, owl: 0, panda: 300 });
  });
});

describe('findPetAboveLead', () => {
  const lead = makePet('lion', { isLead: true, weight: 3 });
  const above = makePet('fox', { weight: 4 });
  const tied = makePet('owl', { weight: 3 });

  test('finds an active pet above the lead but skips an equal-paw pet', () => {
    expect(findPetAboveLead([lead, tied, above])).toBe(above);
  });

  test('ignores hibernating pets and needs an active lead to compare against', () => {
    expect(findPetAboveLead([lead, tied, { ...above, status: 'hibernating' }])).toBeUndefined();
    expect(findPetAboveLead([tied, above])).toBeUndefined();
  });
});

describe('getWeekSummary', () => {
  const pets = [
    makePet('lion', { isLead: true, name: 'Ari' }),
    makePet('fox', { name: 'Juniper' }),
    makePet('owl'),
  ];
  const record: WeekRecord = {
    weekStartDate,
    weeklyHours: 15,
    leadPetId: 'lion',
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
    expect(getWeekSummary(record, pets, logs).message).toContain('Juniper got the most care');
  });
});
