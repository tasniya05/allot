import { describe, expect, test } from 'vitest';
import type { AllotData } from '../allotStore';
import { getCareThisWeek, getWeekSummary } from '../care';
import { deleteCareLog, getCareLogWeeks, isReviewedLogWeek, updateCareLog } from '../careLogs';
import { getWeekHistory } from '../history';
import { getTaskTime } from '../tasks';
import { makeLog, makePet } from './fixtures';

const day = (n: number) => new Date(2025, 1, n);
const now = day(14);
const monday = day(10).toISOString();
const log = { ...makeLog('pip', 15, day(12)), taskId: 'one', taskTitle: 'Old task' };
const data: AllotData = {
  setupComplete: true,
  settings: {
    weekStartDate: monday,
    checkInDay: 'Sunday',
    weeklyHours: 3,
    companionTheme: 'pets',
    appearance: 'system',
  },
  pets: [makePet('pip'), makePet('sol', { status: 'hibernating' })],
  careLogs: [log],
  tasks: [
    { id: 'one', petId: 'pip', title: 'Old task', done: true, createdAt: monday, doneAt: monday },
    { id: 'two', petId: 'sol', title: 'New task', done: false, createdAt: monday },
  ],
  weekRecords: [
    {
      weekStartDate: day(3).toISOString(),
      weekEndDate: day(9).toISOString(),
      checkInDone: true,
      plannedMinutes: { pip: 180 },
      weeklyHours: 3,
    },
    {
      weekStartDate: day(9).toISOString(),
      checkInDone: false,
      plannedMinutes: { sol: 180 },
      weeklyHours: 3,
    },
  ],
};
const edit = { minutes: 25, petId: 'sol', taskId: 'two', timestamp: day(8).toISOString() };

describe('care log corrections', () => {
  test('moves actuals and task time to the new week and companion without touching plans or task state', () => {
    const result = updateCareLog(data, log.id, edit, now);
    expect(result.error).toBeUndefined();
    const updated = result.data!;
    expect(updated.weekRecords).toBe(data.weekRecords);
    expect(updated.tasks).toBe(data.tasks);
    expect(updated.careLogs[0]).toMatchObject({ ...edit, petName: 'sol', taskTitle: 'New task' });
    expect(
      getCareThisWeek('sol', updated.careLogs, day(3).toISOString(), day(9).toISOString()),
    ).toBe(25);
    expect(getWeekHistory(updated).map((week) => week.actualMinutes)).toEqual([0, 25]);
    expect(
      getWeekSummary(updated.weekRecords[0], updated.pets, updated.careLogs).entries.find(
        ({ pet }) => pet.id === 'sol',
      ),
    ).toMatchObject({ given: 25, planned: 0 });
    expect(getTaskTime('one', updated.careLogs)).toBe(0);
    expect(getTaskTime('two', updated.careLogs)).toBe(25);
    expect(data.careLogs[0]).toBe(log);
  });

  test('allows a correction into an unrecorded week without inventing a plan', () => {
    const updated = updateCareLog(
      data,
      log.id,
      { ...edit, taskId: undefined, timestamp: day(1).toISOString() },
      now,
    ).data!;
    expect(updated.careLogs[0].taskTitle).toBeUndefined();
    expect(updated.weekRecords).toBe(data.weekRecords);
    expect(getWeekHistory(updated).at(-1)).toMatchObject({ actualMinutes: 25, weeklyHours: null });
  });

  test('uses recorded week boundaries, including a shortened week, and sorts newest first', () => {
    const weeks = getCareLogWeeks({
      ...data,
      careLogs: [makeLog('pip', 5, day(8)), log, makeLog('pip', 10, day(9))],
    });
    expect(weeks.map((week) => week.data.map(({ minutes }) => minutes))).toEqual([[15, 10], [5]]);
    expect(isReviewedLogWeek(data, day(8))).toBe(true);
    expect(isReviewedLogWeek(data, day(9))).toBe(false);
  });

  test.each([
    { minutes: 0 },
    { minutes: 1.5 },
    { minutes: Infinity },
    { timestamp: 'invalid' },
    { timestamp: day(15).toISOString() },
    { petId: 'missing' },
    { taskId: 'one' },
  ])('rejects invalid changes %o', (changes) => {
    expect(updateCareLog(data, log.id, { ...edit, ...changes }, now).error).toBeTruthy();
    expect(data.careLogs).toEqual([log]);
  });

  test('deletes only the log and reports missing entries', () => {
    const updated = deleteCareLog(data, log.id).data!;
    expect(updated.careLogs).toEqual([]);
    expect(updated.weekRecords).toBe(data.weekRecords);
    expect(updated.tasks).toBe(data.tasks);
    expect(deleteCareLog(updated, log.id).error).toBeTruthy();
    expect(updateCareLog(updated, log.id, edit, now).error).toBeTruthy();
  });
});
