import type { CareLog, Pet } from '../allotStore';

export const weekStart = new Date(2025, 1, 3);
export const weekStartDate = weekStart.toISOString();

export function makePet(id: string, overrides: Partial<Omit<Pet, 'id'>> = {}): Pet {
  return {
    id,
    name: id,
    animal: 'fox',
    lifeArea: 'Learning',
    status: 'active',
    isLead: false,
    weight: 2,
    createdAt: weekStartDate,
    ...overrides,
  };
}

export function makeLog(petId: string, minutes: number, date = new Date(2025, 1, 5, 12)): CareLog {
  return { id: `${petId}-${date.toISOString()}`, petId, minutes, timestamp: date.toISOString() };
}
