import type { AllotData, CareLog } from './allotStore';
import { getWeekEnd, getWeekStart } from './care';

export type CareLogEdit = Pick<CareLog, 'minutes' | 'petId' | 'taskId' | 'timestamp'>;
type LogResult = { data: AllotData; error?: never } | { data?: never; error: string };

export function updateCareLog(
  data: AllotData,
  id: string,
  edit: CareLogEdit,
  now: Date,
): LogResult {
  const original = data.careLogs.find((log) => log.id === id);
  if (!original) return { error: 'This time entry no longer exists.' };
  if (!Number.isSafeInteger(edit.minutes) || edit.minutes < 1) {
    return { error: 'Enter at least 1 whole minute.' };
  }
  const timestamp = new Date(edit.timestamp);
  if (!Number.isFinite(timestamp.getTime())) return { error: 'Choose a valid date and time.' };
  if (timestamp > now) return { error: 'Choose a date and time that isn’t in the future.' };
  const pet = data.pets.find(({ id: petId }) => petId === edit.petId);
  if (!pet && original.petId !== edit.petId) return { error: 'Choose a companion.' };
  const task = data.tasks.find(
    ({ id: taskId, petId }) => taskId === edit.taskId && petId === edit.petId,
  );
  if (edit.taskId !== undefined && !task) return { error: 'Choose a task for this companion.' };

  const petName = pet?.name ?? original.petName;
  const log: CareLog = {
    id,
    petId: edit.petId,
    minutes: edit.minutes,
    timestamp: timestamp.toISOString(),
    ...(petName && { petName }),
    ...(task && { taskId: task.id, taskTitle: task.title }),
  };
  return {
    data: { ...data, careLogs: data.careLogs.map((item) => (item === original ? log : item)) },
  };
}

export function deleteCareLog(data: AllotData, id: string): LogResult {
  const careLogs = data.careLogs.filter((log) => log.id !== id);
  return careLogs.length === data.careLogs.length
    ? { error: 'This time entry no longer exists.' }
    : { data: { ...data, careLogs } };
}

export function isReviewedLogWeek(data: AllotData, date: Date): boolean {
  return data.weekRecords.some(
    (week) =>
      week.checkInDone &&
      date >= new Date(week.weekStartDate) &&
      date < getWeekEnd(week.weekStartDate, week.weekEndDate),
  );
}

interface LogWeek {
  weekStartDate: string;
  weekEndDate: string;
  data: CareLog[];
}

export function getCareLogWeeks({ careLogs, weekRecords, settings }: AllotData): LogWeek[] {
  const records = weekRecords
    .map((week) => ({
      start: new Date(week.weekStartDate).getTime(),
      end: getWeekEnd(week.weekStartDate, week.weekEndDate).getTime(),
    }))
    .sort((a, b) => a.start - b.start);
  const groups = new Map<number, LogWeek>();
  const logs = careLogs
    .map((log) => ({ log, time: new Date(log.timestamp).getTime() }))
    .filter(({ time }) => Number.isFinite(time))
    .sort((a, b) => b.time - a.time);
  let index = records.length - 1;
  for (const { log, time } of logs) {
    while (index >= 0 && records[index].start > time) index--;
    const previous = records[index];
    const next = records[index + 1];
    let start: number;
    let end: number;
    if (previous && time < previous.end) {
      ({ start, end } = previous);
    } else {
      const usual = getWeekStart(new Date(time), settings.checkInDay);
      start = Math.max(usual.getTime(), previous?.end ?? -Infinity);
      end = Math.min(getWeekEnd(usual).getTime(), next?.start ?? Infinity);
    }
    const group = groups.get(start) ?? {
      weekStartDate: new Date(start).toISOString(),
      weekEndDate: new Date(end).toISOString(),
      data: [],
    };
    group.data.push(log);
    groups.set(start, group);
  }
  return [...groups.values()];
}
