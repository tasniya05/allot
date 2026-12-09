import type { CareLog, Pet, WeekRecord } from './allotStore';

export function getWeekSummary(
  record: WeekRecord,
  pets: readonly Pet[],
  logs: readonly CareLog[],
  labels = { companion: 'pet', lead: 'lead' },
) {
  const actualByPet = new Map<string, number>();
  let actual = 0;
  for (const log of getLogsThisWeek(logs, record.weekStartDate, record.weekEndDate)) {
    actual += log.minutes;
    actualByPet.set(log.petId, (actualByPet.get(log.petId) ?? 0) + log.minutes);
  }
  const entries = pets
    .filter((pet) => Object.hasOwn(record.plannedMinutes, pet.id))
    .map((pet) => {
      const planned = record.plannedMinutes[pet.id];
      const given = actualByPet.get(pet.id) ?? 0;
      return { pet, planned, given };
    });
  const total = record.weeklyHours * 60;
  const active = entries.filter((entry) => entry.planned > 0);
  const totals = `You gave ${formatMinutes(actual)} of your ${formatMinutes(total)}.`;
  if (actual < total * 0.35) return { entries, message: `A light week. That happens. ${totals}` };
  if (
    active.length &&
    active.every(({ planned, given }) => Math.abs(given - planned) <= planned * 0.15)
  ) {
    return { entries, message: `Spot on: every ${labels.companion} got close to its share.` };
  }
  const most = entries.find(
    (entry) =>
      entry.given > 0 && entries.every((other) => entry === other || entry.given > other.given),
  );
  const lead = pets.find((pet) => pet.id === record.leadPetId);
  return {
    entries,
    message:
      most && lead && most.pet.id !== lead.id
        ? `${totals} ${most.pet.name} got the most care, even though ${lead.name} was the ${labels.lead}.`
        : totals,
  };
}

export type Mood = 'happy' | 'okay' | 'hungry';

export const CHECK_IN_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;
export type CheckInDay = (typeof CHECK_IN_DAYS)[number];
export const DEFAULT_CHECK_IN_DAY: CheckInDay = 'Sunday';

export function addCalendarDays(date: string | Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function getWeekStart(date: Date, checkInDay: CheckInDay = DEFAULT_CHECK_IN_DAY): Date {
  const start = new Date(date);
  const firstDay = (CHECK_IN_DAYS.indexOf(checkInDay) + 2) % 7;
  start.setHours(0, 0, 0, 0);
  return addCalendarDays(start, -((start.getDay() - firstDay + 7) % 7));
}

export function getWeekEnd(weekStartDate: string | Date, weekEndDate?: string): Date {
  return weekEndDate ? new Date(weekEndDate) : addCalendarDays(weekStartDate, 7);
}

export function getDayOfWeek(date: Date): number {
  return ((date.getDay() + 6) % 7) + 1;
}

export const PAW_WEIGHTS = [1, 2, 3, 4, 5] as const;
export type PawWeight = (typeof PAW_WEIGHTS)[number];
export const DEFAULT_PAW_WEIGHT: PawWeight = 2;
const MAX_PAW_WEIGHT = 5;

export function legacyPawWeight(isLead: boolean): PawWeight {
  return isLead ? 4 : DEFAULT_PAW_WEIGHT;
}

export function findPetAboveLead(pets: readonly Pet[]): Pet | undefined {
  const lead = pets.find((pet) => pet.status === 'active' && pet.isLead);
  return lead && pets.find((pet) => pet.status === 'active' && pet.weight > lead.weight);
}

export function chooseLead(pets: readonly Pet[], petId: string): Pet[] {
  const lead = pets.find((pet) => pet.id === petId && pet.status === 'active');
  if (!lead) return [...pets];
  return pets.map((pet) => ({
    ...pet,
    isLead: pet.id === petId,
    weight: pet.status === 'active' && pet.weight > lead.weight ? lead.weight : pet.weight,
  }));
}

export function setNoLead(pets: readonly Pet[]): Pet[] {
  return pets.map((pet) => ({
    ...pet,
    isLead: false,
    weight: pet.status === 'active' ? DEFAULT_PAW_WEIGHT : pet.weight,
  }));
}

export function withNewPet(pets: readonly Pet[], newPet: Pet): Pet[] {
  // A one-paw lead can tie a new two-paw pet without changing the newcomer's default.
  return [
    ...pets.map((pet) =>
      pet.isLead && pet.weight < newPet.weight ? { ...pet, weight: newPet.weight } : pet,
    ),
    newPet,
  ];
}

export function promotePet(pets: readonly Pet[], petId: string, weight: PawWeight): Pet[] {
  const promotedWeight = weight === MAX_PAW_WEIGHT ? weight : PAW_WEIGHTS[weight];
  return pets.map((pet) =>
    pet.id === petId ? { ...pet, isLead: true, weight: promotedWeight } : { ...pet, isLead: false },
  );
}

export function getSharePercent(minutes: number, weeklyHours: number): number {
  return (minutes / (weeklyHours * 60)) * 100;
}

export function getShares(pets: readonly Pet[], weeklyHours: number): Record<string, number> {
  const weights = pets.map((pet) => (pet.status === 'active' ? pet.weight : 0));
  const total = weights.reduce<number>((sum, weight) => sum + weight, 0);
  return Object.fromEntries(
    pets.map((pet, index) => [pet.id, total ? (weeklyHours * 60 * weights[index]) / total : 0]),
  );
}

export function getCareThisWeek(
  petId: string,
  careLogs: readonly CareLog[],
  weekStartDate: string | Date,
  weekEndDate?: string,
): number {
  return getTotalCareThisWeek(
    careLogs.filter((log) => log.petId === petId),
    weekStartDate,
    weekEndDate,
  );
}

export function getTotalCareThisWeek(
  careLogs: readonly CareLog[],
  weekStartDate: string | Date,
  weekEndDate?: string,
): number {
  return getLogsThisWeek(careLogs, weekStartDate, weekEndDate).reduce(
    (total, log) => total + log.minutes,
    0,
  );
}

export function getLogsThisWeek(
  careLogs: readonly CareLog[],
  weekStartDate: string | Date,
  weekEndDate?: string,
) {
  const start = new Date(weekStartDate);
  const end = getWeekEnd(start, weekEndDate);
  return careLogs.filter(({ timestamp }) => {
    const date = new Date(timestamp);
    return date >= start && date < end;
  });
}

const HOUR_MS = 60 * 60 * 1000;

export function getMood(
  careThisWeek: number,
  share: number,
  weekStartDate: string | Date,
  now: Date,
  weekEndDate?: string,
): Mood {
  const start = new Date(weekStartDate).getTime();
  const elapsed = now.getTime() - start;
  if (elapsed < 12 * HOUR_MS) return 'happy';
  const duration = getWeekEnd(weekStartDate, weekEndDate).getTime() - start;
  const expected = share * Math.min(elapsed / duration, 1);
  if (careThisWeek >= expected * 0.9) return 'happy';
  if (careThisWeek >= expected * 0.5) return 'okay';
  return 'hungry';
}

export function formatMinutes(minutes: number): string {
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const rest = rounded % 60;
  return hours ? `${hours}h${rest ? ` ${rest}m` : ''}` : `${rest}m`;
}
