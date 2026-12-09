import type { AllotData, Animal, PetIdentity, WeekRecord } from './allotStore';
import { getPlannedLeadIds, getWeekEnd } from './care';
import { getCareLogWeeks } from './careLogs';
import { getDisplayName } from './themes';
import { TASK_SIZE_MINUTES, type Task, type TaskSize } from './tasks';

export interface HistoryPet {
  petId: string;
  name: string;
  animal?: Animal;
  icon?: PetIdentity['icon'];
  lifeArea?: string;
  plannedMinutes: number;
  actualMinutes: number;
  napping: boolean;
}

export interface HistoryWeek {
  weekStartDate: string;
  weeklyHours: number | null;
  isCurrent: boolean;
  leadPets: HistoryPet[];
  pets: HistoryPet[];
  actualMinutes: number;
  finishedTasks: Task[];
}

export function recordHistoryNames(
  data: AllotData,
  previousRecords: readonly WeekRecord[],
): AllotData {
  const details = new Map<string, PetIdentity>(
    data.pets.map(({ id, name, plantName, animal, lifeArea, icon }) => [
      id,
      { name, plantName, animal, lifeArea, ...(icon ? { icon } : {}) },
    ]),
  );
  const previousByWeek = new Map(previousRecords.map((record) => [record.weekStartDate, record]));
  const weekRecords = data.weekRecords.map((record) => {
    const previous = previousByWeek.get(record.weekStartDate)?.petDetails;
    const petDetails = { ...previous, ...record.petDetails };
    for (const petId of Object.keys(record.plannedMinutes)) {
      const identity = details.get(petId);
      if (
        identity &&
        (!petDetails[petId] ||
          (!record.preservePlan && record.weekStartDate === data.settings.weekStartDate))
      ) {
        petDetails[petId] = identity;
      }
    }
    return { ...record, petDetails };
  });
  const careLogs = data.careLogs.map((log) => {
    const name = details.get(log.petId)?.name;
    return name && !log.petName ? { ...log, petName: name } : log;
  });
  return { ...data, weekRecords, careLogs };
}

export function getWeekHistory(data: AllotData): HistoryWeek[] {
  const logWeeks = new Map(getCareLogWeeks(data).map((week) => [week.weekStartDate, week]));
  const plans = new Map(data.weekRecords.map((record) => [record.weekStartDate, record]));
  const weekStarts = [...new Set([...plans.keys(), ...logWeeks.keys()])].sort((a, b) =>
    b.localeCompare(a),
  );
  const knownPets = new Map(data.pets.map((pet) => [pet.id, pet] as const));
  const knownDetails = new Map<string, PetIdentity>();
  for (const week of weekStarts) {
    const record = plans.get(week);
    if (!record) continue;
    for (const [id, details] of Object.entries(record.petDetails ?? {})) {
      if (!knownDetails.has(id)) knownDetails.set(id, details);
    }
  }
  const knownNames = new Map<string, string>();
  for (const log of data.careLogs) {
    if (log.petName) knownNames.set(log.petId, log.petName);
  }

  return weekStarts.map((weekStartDate) => {
    const record = plans.get(weekStartDate);
    const planned = record?.plannedMinutes ?? {};
    const logs = logWeeks.get(weekStartDate);
    const totals = new Map<string, number>();
    const names = new Map<string, string>();
    for (const log of logs?.data ?? []) {
      totals.set(log.petId, (totals.get(log.petId) ?? 0) + log.minutes);
      if (log.petName) names.set(log.petId, log.petName);
    }
    const start = new Date(weekStartDate);
    const end = getWeekEnd(start, logs?.weekEndDate ?? record?.weekEndDate);
    const finishedTasks = data.tasks
      .filter(({ done, doneAt }) => {
        if (!done || !doneAt) return false;
        const date = new Date(doneAt);
        return date >= start && date < end;
      })
      .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''));
    const ids = new Set([
      ...Object.keys(planned),
      ...totals.keys(),
      ...finishedTasks.map(({ petId }) => petId),
    ]);
    const leadIds = new Set(getPlannedLeadIds(planned));
    const pets = Array.from(ids, (petId): HistoryPet => {
      const snapshot = record?.petDetails?.[petId];
      const livePet = knownPets.get(petId);
      const details = snapshot ?? livePet ?? knownDetails.get(petId);
      const plannedMinutes = planned[petId] ?? 0;
      const theme = data.settings.companionTheme;
      const name =
        theme === 'pets'
          ? (snapshot?.name ??
            livePet?.name ??
            names.get(petId) ??
            details?.name ??
            knownNames.get(petId) ??
            'Old pet')
          : details
            ? getDisplayName(details, theme)
            : theme === 'plants'
              ? 'Old plant'
              : 'Old area';
      return {
        petId,
        name,
        animal: details?.animal,
        ...(livePet?.icon || details?.icon ? { icon: livePet?.icon ?? details?.icon } : {}),
        lifeArea: details?.lifeArea,
        plannedMinutes,
        actualMinutes: totals.get(petId) ?? 0,
        napping: Object.hasOwn(planned, petId) && plannedMinutes === 0,
      };
    });
    return {
      weekStartDate,
      weeklyHours: record?.weeklyHours ?? null,
      isCurrent: weekStartDate === data.settings.weekStartDate,
      leadPets: pets.filter(({ petId }) => leadIds.has(petId)),
      pets,
      actualMinutes: pets.reduce((total, pet) => total + pet.actualMinutes, 0),
      finishedTasks,
    };
  });
}

export function getGraduatedCompanions(data: AllotData, weeks: readonly HistoryWeek[]) {
  const minutes = new Map<string, number>();
  for (const log of data.careLogs) {
    minutes.set(log.petId, (minutes.get(log.petId) ?? 0) + log.minutes);
  }
  const caredWeeks = new Map<string, number>();
  for (const week of weeks) {
    for (const pet of week.pets) {
      if (pet.actualMinutes > 0) caredWeeks.set(pet.petId, (caredWeeks.get(pet.petId) ?? 0) + 1);
    }
  }
  return data.pets
    .filter((pet) => pet.status === 'graduated')
    .sort((a, b) => (b.graduatedAt ?? '').localeCompare(a.graduatedAt ?? ''))
    .map((pet) => ({
      pet,
      totalMinutes: minutes.get(pet.id) ?? 0,
      weeksCaredFor: caredWeeks.get(pet.id) ?? 0,
    }));
}

export function getPetTrends(completedWeeks: readonly HistoryWeek[]) {
  const trends = new Map<
    string,
    HistoryPet & { nappingWeeks: number; percentageOfPlan: number | null }
  >();
  for (const week of completedWeeks) {
    for (const pet of week.pets) {
      const trend = trends.get(pet.petId);
      const plannedMinutes = pet.plannedMinutes + (trend?.plannedMinutes ?? 0);
      const actualMinutes = pet.actualMinutes + (trend?.actualMinutes ?? 0);
      trends.set(pet.petId, {
        ...(trend ?? pet),
        plannedMinutes,
        actualMinutes,
        nappingWeeks: (trend?.nappingWeeks ?? 0) + Number(pet.napping),
        percentageOfPlan: plannedMinutes ? (actualMinutes / plannedMinutes) * 100 : null,
      });
    }
  }
  return trends;
}

export function getPetTrend(data: AllotData, petId: string, weeks = 4) {
  const completed = getWeekHistory(data)
    .filter((week) => !week.isCurrent)
    .slice(0, Math.max(0, weeks));
  const trend = getPetTrends(completed).get(petId);
  return {
    plannedMinutes: trend?.plannedMinutes ?? 0,
    actualMinutes: trend?.actualMinutes ?? 0,
    percentageOfPlan: trend?.percentageOfPlan ?? null,
  };
}

export function getEstimateAccuracy(data: AllotData) {
  const minutesByTask = new Map<string, number>();
  for (const { taskId, minutes } of data.careLogs) {
    if (taskId) minutesByTask.set(taskId, (minutesByTask.get(taskId) ?? 0) + minutes);
  }
  const bySize = new Map<TaskSize, { count: number; totalRatio: number }>();
  let count = 0;
  let totalRatio = 0;
  for (const { id, done, size } of data.tasks) {
    const actual = minutesByTask.get(id) ?? 0;
    if (!done || !size || actual <= 0) continue;
    const ratio = actual / TASK_SIZE_MINUTES[size];
    const group = bySize.get(size) ?? { count: 0, totalRatio: 0 };
    bySize.set(size, { count: group.count + 1, totalRatio: group.totalRatio + ratio });
    count++;
    totalRatio += ratio;
  }
  if (count < 3) return null;
  let mostUnderestimatedSize: TaskSize | null = null;
  let highestRatio = 1;
  for (const size of ['S', 'M', 'L'] as const) {
    const group = bySize.get(size);
    if (!group) continue;
    const ratio = group.totalRatio / group.count;
    if (ratio > highestRatio) {
      highestRatio = ratio;
      mostUnderestimatedSize = size;
    }
  }
  return { count, averageRatio: totalRatio / count, mostUnderestimatedSize };
}
