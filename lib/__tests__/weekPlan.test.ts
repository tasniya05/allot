import { describe, expect, test } from 'vitest';

import type { AllotData, Pet, WeekRecord } from '../allotStore';
import { getMood, getWeekSummary } from '../care';
import { getWeekHistory } from '../history';
import {
  finishCheckIn,
  getDueCheckIn,
  scheduleCheckInDay,
  shouldShowCheckIn,
  syncCurrentWeek,
} from '../weekPlan';
import { makeLog, makePet, weekStartDate } from './fixtures';

const sunday = new Date(2025, 1, 9, 12);
const nextMonday = new Date(2025, 1, 10);
const nextWeekStartDate = nextMonday.toISOString();
const midweek = new Date(2025, 1, 5, 12);
const previousWeekStartDate = new Date(2025, 0, 27).toISOString();

function makePen(): AllotData {
  return {
    settings: {
      appearance: 'system',
      companionTheme: 'pets',
      weeklyHours: 15,
      checkInDay: 'Sunday',
      weekStartDate,
    },
    pets: [makePet('lion', { isLead: true, weight: 4 }), makePet('fox'), makePet('owl')],
    careLogs: [makeLog('owl', 45)],
    tasks: [],
    weekRecords: [
      {
        weekStartDate: previousWeekStartDate,
        weeklyHours: 10,
        leadPetId: null,
        plannedMinutes: { lion: 200, fox: 200, owl: 200 },
        checkInDone: true,
      },
      {
        weekStartDate,
        weeklyHours: 15,
        leadPetId: 'lion',
        plannedMinutes: { lion: 450, fox: 225, owl: 225 },
        checkInDone: false,
      },
    ],
    setupComplete: true,
  };
}

function makeDraft(pets: Pet[]): Pet[] {
  const [lion, fox, owl] = pets;
  return [
    { ...lion, isLead: false, weight: 2 },
    { ...fox, isLead: true, weight: 3 },
    { ...owl, status: 'hibernating' },
  ];
}

describe('shouldShowCheckIn', () => {
  test('shows the reminder on Sunday for an unfinished current week', () => {
    expect(shouldShowCheckIn(makePen(), sunday)).toBe(true);
  });

  test('shows the reminder on Monday when the previous week is unfinished', () => {
    const rolledOver = syncCurrentWeek(makePen(), nextMonday);
    expect(shouldShowCheckIn(rolledOver, nextMonday)).toBe(true);
  });

  test('does not show the reminder midweek', () => {
    expect(shouldShowCheckIn(makePen(), midweek)).toBe(false);
  });

  test('hides the reminder once reviewed, even if the new week is unfinished on Monday', () => {
    const data = makePen();
    const checkedIn = finishCheckIn(data, makeDraft(data.pets), weekStartDate, sunday);
    expect(shouldShowCheckIn(checkedIn, sunday)).toBe(false);
    expect(shouldShowCheckIn(syncCurrentWeek(checkedIn, nextMonday), nextMonday)).toBe(false);
  });
});

describe('Sunday check-in and Monday rollover', () => {
  test('a midweek check-in schedules next week and clears the upcoming reminder', () => {
    const data = makePen();
    const draft = makeDraft(data.pets);
    const checkedIn = finishCheckIn(data, draft, weekStartDate, midweek);
    expect(checkedIn.pets).toEqual(data.pets);
    expect(checkedIn.nextWeekPlan).toEqual({ weekStartDate: nextWeekStartDate, pets: draft });
    expect(shouldShowCheckIn(checkedIn, sunday)).toBe(false);
  });
  test('finishes the review and schedules the draft without changing this week’s pets or shares', () => {
    const data = makePen();
    const draft = makeDraft(data.pets);
    const checkedIn = finishCheckIn(data, draft, weekStartDate, sunday);
    const stillSunday = syncCurrentWeek(checkedIn, sunday);

    expect(checkedIn.nextWeekPlan).toEqual({ weekStartDate: nextWeekStartDate, pets: draft });
    expect(checkedIn.pets).toEqual(makePen().pets);
    expect(checkedIn.weekRecords).toEqual([
      data.weekRecords[0],
      { ...data.weekRecords[1], checkInDone: true },
    ]);
    expect(stillSunday.pets).toEqual(makePen().pets);
    expect(stillSunday.weekRecords).toEqual(checkedIn.weekRecords);
    expect(stillSunday.nextWeekPlan).toEqual(checkedIn.nextWeekPlan);
  });

  test('applies the draft exactly on Monday and appends a record without changing past records', () => {
    const data = makePen();
    const draft = makeDraft(data.pets);
    const checkedIn = finishCheckIn(data, draft, weekStartDate, sunday);
    const pastRecords = structuredClone(checkedIn.weekRecords);
    const rolledOver = syncCurrentWeek(checkedIn, nextMonday);
    const nextRecord: WeekRecord = {
      weekStartDate: nextWeekStartDate,
      weeklyHours: 15,
      leadPetId: 'fox',
      plannedMinutes: { lion: 360, fox: 540, owl: 0 },
      checkInDone: false,
    };

    expect(rolledOver.settings).toEqual({
      weeklyHours: 15,
      checkInDay: 'Sunday',
      weekStartDate: nextWeekStartDate,
    });
    expect(rolledOver.pets).toEqual(draft);
    expect(rolledOver.nextWeekPlan).toBeUndefined();
    expect(rolledOver.weekRecords).toEqual([...pastRecords, nextRecord]);
    expect(rolledOver.careLogs).toEqual(makePen().careLogs);
    expect(syncCurrentWeek(rolledOver, nextMonday).weekRecords).toEqual(rolledOver.weekRecords);
  });

  test('keeps a pet added after Sunday’s review active and gives it a Monday share', () => {
    const data = makePen();
    const draft = makeDraft(data.pets);
    const checkedIn = finishCheckIn(data, draft, weekStartDate, sunday);
    const newcomer = makePet('panda', { createdAt: new Date(2025, 1, 9, 18).toISOString() });
    const withNewcomer = syncCurrentWeek(
      { ...checkedIn, pets: [...checkedIn.pets, newcomer] },
      sunday,
    );
    const pastRecords = structuredClone(withNewcomer.weekRecords);
    const rolledOver = syncCurrentWeek(withNewcomer, nextMonday);

    expect(rolledOver.pets).toEqual([...draft, newcomer]);
    expect(rolledOver.weekRecords.slice(0, -1)).toEqual(pastRecords);
    expect(rolledOver.weekRecords.at(-1)?.plannedMinutes.panda).toBeCloseTo(900 * (2 / 7), 10);
  });
});

function switchToFriday() {
  const data = makePen();
  return { ...data, settings: scheduleCheckInDay(data.settings, 'Friday', midweek) };
}

describe('rescheduling a check-in', () => {
  const friday = new Date(2025, 1, 14, 12);
  const saturday = new Date(2025, 1, 15);

  test('keeps the old week intact, then switches to Friday', () => {
    const pending = switchToFriday();
    expect(pending.settings.pendingCheckInDay).toEqual({
      day: 'Friday',
      startsOn: nextWeekStartDate,
    });
    expect(syncCurrentWeek(pending, sunday).settings).toMatchObject({
      checkInDay: 'Sunday',
      weekStartDate,
    });
    expect(getDueCheckIn(pending, sunday)).toEqual({ week: weekStartDate, missed: false });

    const first = syncCurrentWeek(pending, nextMonday);
    expect(first.settings).toMatchObject({
      checkInDay: 'Friday',
      weekStartDate: nextWeekStartDate,
      weekEndDate: saturday.toISOString(),
    });
    expect(first.settings.pendingCheckInDay).toBeUndefined();
    expect(getDueCheckIn(first, nextMonday)).toEqual({ week: weekStartDate, missed: true });
    expect(getDueCheckIn(first, new Date(2025, 1, 11))).toBeNull();
    expect(getDueCheckIn(first, friday)).toEqual({ week: nextWeekStartDate, missed: false });

    const regular = syncCurrentWeek(first, saturday);
    expect(regular.settings.weekStartDate).toBe(saturday.toISOString());
    expect(regular.settings.weekEndDate).toBeUndefined();
    expect(getDueCheckIn(regular, saturday)).toEqual({ week: nextWeekStartDate, missed: true });
    expect(getDueCheckIn(regular, new Date(2025, 1, 16))).toBeNull();
  });

  test('keeps a scheduled plan for the transition week, then switches the next plan on Saturday', () => {
    const pending = switchToFriday();
    const draft = makeDraft(pending.pets);
    const reviewed = finishCheckIn(pending, draft, weekStartDate, sunday);
    expect(syncCurrentWeek(reviewed, sunday).pets).toEqual(pending.pets);
    const first = syncCurrentWeek(reviewed, nextMonday);
    expect(first.pets).toEqual(draft);
    expect(getDueCheckIn(first, nextMonday)).toBeNull();

    const checkedIn = finishCheckIn(first, pending.pets, nextWeekStartDate, friday);
    expect(checkedIn.nextWeekPlan?.weekStartDate).toBe(saturday.toISOString());
    expect(syncCurrentWeek(checkedIn, friday).pets).toEqual(draft);
    const rolled = syncCurrentWeek(checkedIn, saturday);
    expect(rolled.pets).toEqual(pending.pets);
    expect(rolled.nextWeekPlan).toBeUndefined();
    expect(getDueCheckIn(rolled, saturday)).toBeNull();
  });

  test('does not count Saturday care in the shortened transition week', () => {
    const first = syncCurrentWeek(switchToFriday(), friday);
    const regular = syncCurrentWeek(first, saturday);
    const careLogs = [makeLog('owl', 30, friday), makeLog('owl', 45, saturday)];
    const record = first.weekRecords.at(-1)!;
    expect(
      getWeekSummary(record, first.pets, careLogs).entries.find(({ pet }) => pet.id === 'owl')
        ?.given,
    ).toBe(30);
    expect(
      getWeekHistory({ ...regular, careLogs })
        .slice(0, 2)
        .map((week) => week.actualMinutes),
    ).toEqual([45, 30]);
    expect(getMood(40, 100, record.weekStartDate, friday, record.weekEndDate)).toBe('hungry');
  });

  test('selecting the current day again cancels a pending change', () => {
    const pending = switchToFriday();
    const settings = scheduleCheckInDay(pending.settings, 'Sunday', sunday);
    expect(settings.pendingCheckInDay).toBeUndefined();
    expect(syncCurrentWeek({ ...pending, settings }, nextMonday).settings.checkInDay).toBe(
      'Sunday',
    );
  });
});
