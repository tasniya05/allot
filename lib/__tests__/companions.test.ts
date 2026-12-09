import { expect, test, vi } from 'vitest';

import { createSetupData } from '../allotStore';
import { addCalendarDays, getShares } from '../care';
import { deleteCompanion, graduate, restore } from '../companions';
import { getGraduatedCompanions, getWeekHistory } from '../history';
import { checkInDraft, finishCheckIn, snapshotPlan, syncCurrentWeek } from '../weekPlan';
import { makeLog, makePet, weekStart, weekStartDate } from './fixtures';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));

const now = addCalendarDays(weekStart, 2);
const nextWeek = addCalendarDays(weekStart, 7);

function makeData() {
  const leo = makePet('leo', { name: 'Leo', plantName: 'Sunny', weight: 4 });
  const pip = makePet('pip');
  const data = createSetupData(12, [leo, pip], now);
  const previousWeek = addCalendarDays(weekStart, -7).toISOString();
  return {
    ...data,
    careLogs: [
      makeLog('leo', 20),
      makeLog('leo', 10, now),
      makeLog('leo', 30, addCalendarDays(now, -7)),
      makeLog('pip', 15),
    ],
    tasks: [
      {
        id: 'task-leo',
        petId: 'leo',
        title: 'Send an application',
        done: false,
        createdAt: weekStartDate,
      },
      {
        id: 'task-pip',
        petId: 'pip',
        title: 'Read a chapter',
        done: false,
        createdAt: weekStartDate,
      },
    ],
    weekRecords: [
      snapshotPlan({ ...data.settings, weekStartDate: previousWeek }, data.pets),
      { ...data.weekRecords[0], petDetails: { leo, pip } },
    ],
    nextWeekPlan: { weekStartDate: nextWeek.toISOString(), pets: data.pets },
  };
}

test('graduation keeps history, reallocates the live budget, and cannot be undone by rollover or check-in', () => {
  const data = makeData();
  const graduated = graduate(data, 'leo', now);
  expect(graduated.pets[0]).toMatchObject({ status: 'graduated', graduatedAt: now.toISOString() });
  expect(data.pets[0].status).toBe('active');
  expect(graduated.careLogs).toBe(data.careLogs);
  expect(graduated.tasks).toBe(data.tasks);
  expect(graduated.nextWeekPlan?.pets.map((pet) => pet.id)).toEqual(['pip']);
  expect(getShares(graduated.pets, 12)).toEqual({ leo: 0, pip: 720 });
  expect(checkInDraft(graduated, weekStartDate).map((pet) => pet.id)).toEqual(['pip']);
  expect(syncCurrentWeek(graduated, now).weekRecords.map((week) => week.plannedMinutes)).toEqual(
    data.weekRecords.map((week) => week.plannedMinutes),
  );
  const rolled = syncCurrentWeek(graduated, nextWeek);
  expect(rolled.pets[0].status).toBe('graduated');
  expect(rolled.weekRecords.at(-1)?.plannedMinutes).toEqual({ pip: 720 });
  const late = finishCheckIn(rolled, data.pets, weekStartDate, nextWeek);
  expect(late.pets[0].status).toBe('graduated');
  expect(getGraduatedCompanions(rolled, getWeekHistory(rolled))).toEqual([
    { pet: graduated.pets[0], totalMinutes: 60, weeksCaredFor: 2 },
  ]);
  expect(graduate(graduated, 'leo', nextWeek)).toBe(graduated);
});

test('bringing a companion back keeps its history and names without occupying an active slot', () => {
  const data = makeData();
  const graduated = graduate(data, 'leo', now);
  const full = {
    ...graduated,
    pets: [...graduated.pets, ...['a', 'b', 'c', 'd'].map((id) => makePet(id))],
  };
  const restored = restore(full, 'leo');
  expect(restored.pets[0]).toMatchObject({
    status: 'hibernating',
    name: 'Leo',
    plantName: 'Sunny',
  });
  expect(restored.pets[0]).not.toHaveProperty('graduatedAt');
  expect(restored.pets.filter((pet) => pet.status === 'active')).toHaveLength(5);
  expect(restored.careLogs).toBe(full.careLogs);
  expect(restored.tasks).toBe(full.tasks);
  expect(syncCurrentWeek(restored, now).weekRecords).toEqual(graduated.weekRecords);
  expect(restore(restored, 'leo')).toBe(restored);
});

test('deleting removes only that companion and all its records, including saved identity and scheduled changes', () => {
  const data = makeData();
  const removed = deleteCompanion(data, 'leo');
  expect(removed.pets.map((pet) => pet.id)).toEqual(['pip']);
  expect(removed.careLogs).toEqual([data.careLogs[3]]);
  expect(removed.tasks).toEqual([data.tasks[1]]);
  expect(removed.nextWeekPlan?.pets).toEqual([data.pets[1]]);
  for (const record of removed.weekRecords) {
    expect(record.plannedMinutes).toEqual({ pip: 240 });
    expect(record.petDetails?.leo).toBeUndefined();
  }
  const saved = syncCurrentWeek(removed, now);
  expect(getWeekHistory(saved).every((week) => week.pets.every((pet) => pet.petId !== 'leo'))).toBe(
    true,
  );
  expect(data.weekRecords[1].petDetails?.leo.name).toBe('Leo');
});
