import { describe, expect, test } from 'vitest';

import type { AllotData, WeekRecord } from '../allotStore';
import {
  getEstimateAccuracy,
  getPetTrend,
  getPetTrends,
  getWeekHistory,
  recordHistoryNames,
} from '../history';
import type { Task } from '../tasks';
import { makeLog, makePet } from './fixtures';

const date = (day: number) => new Date(2026, 11, day);
const current = date(7).toISOString();
const previous = date(0).toISOString();

function record(day: number, plannedMinutes: WeekRecord['plannedMinutes']): WeekRecord {
  return {
    weekStartDate: date(day).toISOString(),
    weeklyHours: 15,
    plannedMinutes,
    checkInDone: false,
  };
}

function task(id: string, options: Partial<Task> = {}): Task {
  return {
    id,
    petId: 'pip',
    title: id,
    createdAt: previous,
    done: true,
    doneAt: previous,
    ...options,
  };
}

function pen(overrides: Partial<AllotData> = {}): AllotData {
  return {
    settings: {
      appearance: 'system',
      companionTheme: 'pets',
      weeklyHours: 15,
      checkInDay: 'Sunday',
      weekStartDate: current,
    },
    setupComplete: true,
    pets: [makePet('pip', { name: 'Pip' }), makePet('sol', { name: 'Sol' })],
    careLogs: [
      makeLog('pip', 45, date(0)),
      makeLog('pip', 15, date(6)),
      makeLog('pip', 90, date(7)),
    ],
    tasks: [],
    weekRecords: [record(0, { pip: 60, sol: 0 }), record(7, { pip: 120, sol: 780 })],
    ...overrides,
  };
}

describe('getWeekHistory', () => {
  test('derives co-leads from the saved plan rather than current paws or logged time', () => {
    const data = pen({ weekRecords: [record(0, { pip: 360, sol: 360, bao: 180, leo: 0 })] });
    expect(
      getWeekHistory(data)
        .find((week) => week.weekStartDate === previous)
        ?.leadPets.map(({ petId }) => petId),
    ).toEqual(['pip', 'sol']);
  });
  test('orders records newest first, labels the current week, and uses half-open local weeks', () => {
    const data = pen({
      tasks: [task('older'), task('newer', { doneAt: current }), task('open', { done: false })],
    });
    const [now, last] = getWeekHistory(data);
    expect(now).toMatchObject({
      weekStartDate: current,
      weeklyHours: 15,
      isCurrent: true,
      actualMinutes: 90,
    });
    expect(last).toMatchObject({ weekStartDate: previous, isCurrent: false, actualMinutes: 60 });
    expect(last.leadPets).toEqual([]);
    expect(now.leadPets).toMatchObject([{ name: 'Sol', plannedMinutes: 780 }]);
    expect(last.pets.find(({ petId }) => petId === 'sol')).toMatchObject({
      napping: true,
      plannedMinutes: 0,
    });
    expect(now.pets.find(({ petId }) => petId === 'sol')?.napping).toBe(false);
    expect(now.finishedTasks.map(({ id }) => id)).toEqual(['newer']);
    expect(last.finishedTasks.map(({ id }) => id)).toEqual(['older']);
    expect(data.weekRecords[0].weekStartDate).toBe(previous);
  });

  test('keeps removed pets from snapshots, logs and task-only weeks without inferring a nap from a missing plan', () => {
    const data = pen({
      pets: [],
      weekRecords: [
        {
          ...record(0, { pip: 60, unknown: 0 }),
          petDetails: { pip: { name: 'Pip', animal: 'fox', lifeArea: 'Learning' } },
        },
      ],
      careLogs: [{ ...makeLog('log-only', 12, date(1)), petName: 'Bao' }],
      tasks: [task('task-only', { petId: 'task-pet' })],
    });
    const [week] = getWeekHistory(data);
    expect(week.pets).toMatchObject([
      { name: 'Pip', animal: 'fox', actualMinutes: 0 },
      { name: 'Old pet', napping: true },
      { name: 'Bao', plannedMinutes: 0, actualMinutes: 12, napping: false },
      { name: 'Old pet', napping: false },
    ]);
  });

  test('preserves archived names on later saves', () => {
    const data = pen();
    const captured = recordHistoryNames(data, data.weekRecords);
    const removed = recordHistoryNames({ ...captured, pets: [] }, captured.weekRecords);
    expect(getWeekHistory(removed)[1].pets.find(({ petId }) => petId === 'pip')?.name).toBe('Pip');
    expect(removed.careLogs[0].petName).toBe('Pip');
    expect(data.careLogs[0].petName).toBeUndefined();
  });
});

describe('getPetTrend', () => {
  test('totals the latest N completed records regardless of check-in and excludes the current week', () => {
    const first = pen();
    const data = pen({
      weekRecords: [
        ...first.weekRecords,
        record(-7, { pip: 240 }),
        record(-14, { pip: 60 }),
        record(-21, { pip: 60 }),
        record(-28, { pip: 2000 }),
      ],
      careLogs: [...first.careLogs, makeLog('pip', 90, date(-7))],
    });
    expect(getPetTrend(data, 'pip')).toEqual({
      plannedMinutes: 420,
      actualMinutes: 150,
      percentageOfPlan: (150 / 420) * 100,
    });
    expect(getPetTrend(data, 'pip', 1)).toEqual({
      plannedMinutes: 60,
      actualMinutes: 60,
      percentageOfPlan: 100,
    });
    expect(getPetTrend(data, 'sol').percentageOfPlan).toBeNull();
    expect(
      getPetTrends(getWeekHistory(data).filter((week) => !week.isCurrent)).get('sol')?.nappingWeeks,
    ).toBe(1);
  });
});

describe('getEstimateAccuracy', () => {
  test('averages ratios per task and selects the size with the highest mean ratio', () => {
    const tasks = [
      task('small', { size: 'S' }),
      task('medium', { size: 'M' }),
      task('large', { size: 'L' }),
      task('unlogged', { size: 'L' }),
      task('open', { size: 'M', done: false }),
      task('unsized'),
    ];
    const careLogs = [
      { ...makeLog('pip', 45, date(0)), taskId: 'small' },
      { ...makeLog('pip', 15, date(6)), taskId: 'small' },
      { ...makeLog('pip', 30, date(0)), taskId: 'medium' },
      { ...makeLog('pip', 300, date(7)), taskId: 'large' },
      { ...makeLog('pip', 500, date(1)), taskId: 'open' },
      { ...makeLog('pip', 500, date(2)), taskId: 'unsized' },
    ];
    expect(getEstimateAccuracy(pen({ tasks, careLogs }))).toEqual({
      count: 3,
      averageRatio: 5 / 3,
      mostUnderestimatedSize: 'L',
    });
    expect(
      getEstimateAccuracy(
        pen({ tasks, careLogs: careLogs.filter(({ taskId }) => taskId !== 'medium') }),
      ),
    ).toBeNull();
  });

  test('does not call a size underestimated when tasks took no longer than planned', () => {
    const tasks = ['one', 'two', 'three'].map((id) => task(id, { size: 'S' }));
    const careLogs = tasks.map(({ id }, index) => ({
      ...makeLog('pip', 30, date(index)),
      taskId: id,
    }));
    expect(getEstimateAccuracy(pen({ tasks, careLogs }))).toEqual({
      count: 3,
      averageRatio: 1,
      mostUnderestimatedSize: null,
    });
  });
});
