import type { AllotData, Pet, Settings, WeekRecord } from './allotStore';
import { addCalendarDays, getShares, getWeekEnd, getWeekStart, type CheckInDay } from './care';

// The first week on a new schedule starts when the old week ends, even if
// that is later than the usual start for the new check-in day.
function getWeekBounds(date: Date, checkInDay: CheckInDay, startsOn?: string) {
  const regularStart = getWeekStart(date, checkInDay);
  const regularEnd = getWeekEnd(regularStart);
  const start =
    startsOn !== undefined && regularStart < new Date(startsOn)
      ? startsOn
      : regularStart.toISOString();
  return {
    weekStartDate: start,
    weekEndDate: start === regularStart.toISOString() ? undefined : regularEnd.toISOString(),
  };
}

export function getCurrentWeekSettings(settings: Settings, date: Date): Settings {
  const change = settings.pendingCheckInDay;
  const schedule =
    change && date >= new Date(change.startsOn)
      ? {
          ...settings,
          checkInDay: change.day,
          checkInDayStartsOn: change.startsOn,
          pendingCheckInDay: undefined,
        }
      : settings;
  return { ...schedule, ...getWeekBounds(date, schedule.checkInDay, schedule.checkInDayStartsOn) };
}

export function scheduleCheckInDay(settings: Settings, day: CheckInDay, date: Date): Settings {
  const current = getCurrentWeekSettings(settings, date);
  return {
    ...current,
    pendingCheckInDay:
      day === current.checkInDay
        ? undefined
        : {
            day,
            startsOn: getWeekEnd(current.weekStartDate, current.weekEndDate).toISOString(),
          },
  };
}

export const MAX_ACTIVE_PETS = 5;

export function getWeekRecord(records: readonly WeekRecord[], weekStartDate: string) {
  return records.find((record) => record.weekStartDate === weekStartDate);
}

export function snapshotPlan(
  settings: Settings,
  pets: readonly Pet[],
  checkInDone = false,
): WeekRecord {
  return {
    weekStartDate: settings.weekStartDate,
    ...(settings.weekEndDate && { weekEndDate: settings.weekEndDate }),
    weeklyHours: settings.weeklyHours,
    leadPetId: pets.find((pet) => pet.status === 'active' && pet.isLead)?.id ?? null,
    plannedMinutes: getShares(pets, settings.weeklyHours),
    checkInDone,
  };
}

export function getDueCheckIn(data: AllotData, date: Date) {
  const { weekStartDate, weekEndDate } = getCurrentWeekSettings(data.settings, date);
  const today = new Date(date);
  today.setHours(0, 0, 0, 0);
  if (today.toISOString() === weekStartDate) {
    const missed = data.weekRecords.find(
      (record) =>
        !record.checkInDone &&
        getWeekEnd(record.weekStartDate, record.weekEndDate).toISOString() === weekStartDate,
    );
    if (missed) return { week: missed.weekStartDate, missed: true };
  }
  if (today.getTime() === addCalendarDays(getWeekEnd(weekStartDate, weekEndDate), -1).getTime()) {
    const current = getWeekRecord(data.weekRecords, weekStartDate);
    if (current && !current.checkInDone) return { week: weekStartDate, missed: false };
  }
  return null;
}

export function shouldShowCheckIn(data: AllotData, date: Date) {
  return getDueCheckIn(data, date) !== null;
}

function applyScheduledPets(pets: Pet[], draft: Pet[]): Pet[] {
  const byId = new Map(draft.map((pet) => [pet.id, pet]));
  const merged = pets.map((pet) => {
    const planned = byId.get(pet.id);
    return planned
      ? { ...pet, status: planned.status, isLead: planned.isLead, weight: planned.weight }
      : pet;
  });
  // Preserve pets added after the check-in. If needed, defer planned wakes to keep five spots.
  const awake = merged.filter((pet) => pet.status === 'active');
  const priority = [...awake].sort(
    (a, b) =>
      Number(!byId.has(b.id)) - Number(!byId.has(a.id)) ||
      Number(b.isLead) - Number(a.isLead) ||
      Number(pets.find((pet) => pet.id === b.id)?.status === 'active') -
        Number(pets.find((pet) => pet.id === a.id)?.status === 'active'),
  );
  const kept = new Set(priority.slice(0, MAX_ACTIVE_PETS).map((pet) => pet.id));
  const lead = awake.find((pet) => byId.has(pet.id) && pet.isLead && kept.has(pet.id));
  const maxWeight = awake.reduce<Pet['weight']>(
    (weight, pet) => (kept.has(pet.id) && pet.weight > weight ? pet.weight : weight),
    1,
  );
  return merged.map((pet) => ({
    ...pet,
    status: kept.has(pet.id) ? 'active' : 'hibernating',
    isLead: pet.id === lead?.id,
    weight: pet.id === lead?.id ? maxWeight : pet.weight,
  }));
}

export function checkInDraft(data: AllotData, week: string) {
  if (!data.nextWeekPlan || week < data.settings.weekStartDate) return data.pets;
  return applyScheduledPets(data.pets, data.nextWeekPlan.pets);
}

export function finishCheckIn(
  data: AllotData,
  pets: Pet[],
  reviewedWeek: string,
  date: Date,
): AllotData {
  const currentWeek = getCurrentWeekSettings(data.settings, date);
  const weekRecords = data.weekRecords.map((record) =>
    record.weekStartDate === reviewedWeek && !record.checkInDone
      ? { ...record, checkInDone: true }
      : record,
  );
  if (reviewedWeek < currentWeek.weekStartDate)
    return { ...data, pets, weekRecords, nextWeekPlan: undefined };
  return {
    ...data,
    weekRecords,
    nextWeekPlan: {
      weekStartDate: getWeekEnd(currentWeek.weekStartDate, currentWeek.weekEndDate).toISOString(),
      pets,
    },
  };
}

export function syncCurrentWeek(data: AllotData, now: Date): AllotData {
  const settings = getCurrentWeekSettings(data.settings, now);
  const { weekStartDate } = settings;
  const scheduled = data.nextWeekPlan;
  const applyPlan = scheduled && scheduled.weekStartDate <= weekStartDate;
  const pets = applyPlan ? applyScheduledPets(data.pets, scheduled.pets) : data.pets;
  const current = getWeekRecord(data.weekRecords, weekStartDate);
  const snapshot = snapshotPlan(settings, pets, current?.checkInDone);
  return {
    ...data,
    settings,
    pets,
    nextWeekPlan: applyPlan ? undefined : scheduled,
    weekRecords: current
      ? data.weekRecords.map((record) => (record === current ? snapshot : record))
      : [...data.weekRecords, snapshot],
  };
}
