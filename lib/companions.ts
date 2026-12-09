import type { AllotData } from './allotStore';

function withoutId<T>(entries: Record<string, T>, id: string): Record<string, T> {
  const { [id]: _removed, ...rest } = entries;
  return rest;
}

function withoutScheduledCompanion(data: AllotData, id: string) {
  const plan = data.nextWeekPlan;
  return plan && { ...plan, pets: plan.pets.filter((pet) => pet.id !== id) };
}

export function graduate(data: AllotData, id: string, now: Date): AllotData {
  const pet = data.pets.find((entry) => entry.id === id);
  if (!pet || pet.status === 'graduated') return data;
  return {
    ...data,
    pets: data.pets.map((entry) =>
      entry === pet ? { ...entry, status: 'graduated', graduatedAt: now.toISOString() } : entry,
    ),
    // Keep a coherent before-graduation plan in History, even after a restore.
    weekRecords: data.weekRecords.map((record) =>
      record.weekStartDate === data.settings.weekStartDate &&
      Object.hasOwn(record.plannedMinutes, id)
        ? { ...record, preservePlan: true }
        : record,
    ),
    nextWeekPlan: withoutScheduledCompanion(data, id),
  };
}

export function restore(data: AllotData, id: string): AllotData {
  const pet = data.pets.find((entry) => entry.id === id);
  if (pet?.status !== 'graduated') return data;
  const { graduatedAt: _graduatedAt, ...identity } = pet;
  return {
    ...data,
    pets: data.pets.map((entry) =>
      entry === pet ? { ...identity, status: 'hibernating' } : entry,
    ),
    nextWeekPlan: withoutScheduledCompanion(data, id),
  };
}

export function deleteCompanion(data: AllotData, id: string): AllotData {
  return {
    ...data,
    pets: data.pets.filter((pet) => pet.id !== id),
    careLogs: data.careLogs.filter((log) => log.petId !== id),
    tasks: data.tasks.filter((task) => task.petId !== id),
    weekRecords: data.weekRecords.map((record) => ({
      ...record,
      plannedMinutes: withoutId(record.plannedMinutes, id),
      petDetails: record.petDetails && withoutId(record.petDetails, id),
    })),
    nextWeekPlan: withoutScheduledCompanion(data, id),
  };
}
