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

export function getShares(pets: readonly Pet[], weeklyHours: number): Record<string, number> {
  const weights = pets.map((pet) => (pet.status === 'hibernating' ? 0 : pet.isLead ? 2 : 1));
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
  const start = new Date(weekStartDate);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return careLogs.reduce((total, log) => {
    const timestamp = new Date(log.timestamp);
    return timestamp >= start && timestamp < end ? total + log.minutes : total;
  }, 0);
}

/** dayOfWeek is Monday (1) through Sunday (7). */
export function getMood(careThisWeek: number, share: number, dayOfWeek: number): Mood {
  const expected = (share * dayOfWeek) / 7;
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
