import type { AllotData, Pet, Settings, WeekRecord } from './allotStore';
import { getDayOfWeek, getShares, getWeekStart } from './care';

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
    weeklyHours: settings.weeklyHours,
    leadPetId: pets.find((pet) => pet.status === 'active' && pet.isLead)?.id ?? null,
    plannedMinutes: getShares(pets, settings.weeklyHours),
    checkInDone,
  };
}

function adjacentWeek(weekStart: Date, offset: -7 | 7) {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + offset);
  return date.toISOString();
}

export function getCheckInWeek(date: Date) {
  const monday = getWeekStart(date);
  return getDayOfWeek(date) === 1 ? adjacentWeek(monday, -7) : monday.toISOString();
}

export function shouldShowCheckIn(data: AllotData, date: Date) {
  const day = getDayOfWeek(date);
  if (day !== 1 && day !== 7) return false;
  const record = getWeekRecord(data.weekRecords, getCheckInWeek(date));
  return Boolean(record && !record.checkInDone);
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

export function checkInDraft(data: AllotData, date: Date, week = getCheckInWeek(date)) {
  if (!data.nextWeekPlan || week < data.settings.weekStartDate) return data.pets;
  return applyScheduledPets(data.pets, data.nextWeekPlan.pets);
}

export function finishCheckIn(
  data: AllotData,
  pets: Pet[],
  reviewedWeek: string,
  date: Date,
): AllotData {
  const currentWeek = getWeekStart(date);
  const weekRecords = data.weekRecords.map((record) =>
    record.weekStartDate === reviewedWeek && !record.checkInDone
      ? { ...record, checkInDone: true }
      : record,
  );
  if (reviewedWeek < currentWeek.toISOString())
    return { ...data, pets, weekRecords, nextWeekPlan: undefined };
  return {
    ...data,
    weekRecords,
    nextWeekPlan: { weekStartDate: adjacentWeek(currentWeek, 7), pets },
  };
}

export function syncCurrentWeek(data: AllotData, now: Date): AllotData {
  const weekStartDate = getWeekStart(now).toISOString();
  const settings = { ...data.settings, weekStartDate };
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
