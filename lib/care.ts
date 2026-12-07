import type { CareLog, Pet } from './allotStore';

export type Mood = 'happy' | 'okay' | 'hungry';

export function getWeekStart(date: Date): Date {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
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
): number {
  return getTotalCareThisWeek(
    careLogs.filter((log) => log.petId === petId),
    weekStartDate,
  );
}

export function getTotalCareThisWeek(
  careLogs: readonly CareLog[],
  weekStartDate: string | Date,
): number {
  return getLogsThisWeek(careLogs, weekStartDate).reduce((total, log) => total + log.minutes, 0);
}

export function getLogsThisWeek(careLogs: readonly CareLog[], weekStartDate: string | Date) {
  const start = new Date(weekStartDate);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return careLogs.filter(({ timestamp }) => {
    const date = new Date(timestamp);
    return date >= start && date < end;
  });
}

const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * HOUR_MS;

export function getMood(
  careThisWeek: number,
  share: number,
  weekStartDate: string | Date,
  now: Date,
): Mood {
  const elapsed = now.getTime() - new Date(weekStartDate).getTime();
  if (elapsed < 12 * HOUR_MS) return 'happy';
  const expected = share * Math.min(elapsed / WEEK_MS, 1);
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
