import type { AllotData, CareLog, Pet } from './allotStore';
import { getWeekEnd } from './care';

export const TASK_SIZE_MINUTES = { S: 30, M: 60, L: 120 } as const;
export type TaskSize = keyof typeof TASK_SIZE_MINUTES;

export interface Task {
  id: string;
  petId: string;
  title: string;
  done: boolean;
  createdAt: string;
  doneAt?: string;
  size?: TaskSize;
}

export const MAX_OPEN_TASKS = 5;

export function getTaskTime(taskId: string, careLogs: readonly CareLog[]): number {
  return careLogs.reduce((total, log) => (log.taskId === taskId ? total + log.minutes : total), 0);
}

export function getOpenTasks(tasks: readonly Task[], petId: string): Task[] {
  return tasks.filter((task) => task.petId === petId && !task.done);
}

export function addTask(
  tasks: Task[],
  pet: Pick<Pet, 'id' | 'status'>,
  input: Pick<Task, 'id' | 'title' | 'createdAt' | 'size'>,
): Task[] {
  const title = input.title.trim();
  if (pet.status !== 'active' || !title || getOpenTasks(tasks, pet.id).length >= MAX_OPEN_TASKS) {
    return tasks;
  }
  return [...tasks, { ...input, title, petId: pet.id, done: false }];
}

export function completeTask(
  tasks: Task[],
  pet: Pick<Pet, 'id' | 'status'>,
  taskId: string,
  doneAt: string,
): Task[] {
  if (
    pet.status !== 'active' ||
    !tasks.some((task) => task.id === taskId && task.petId === pet.id && !task.done)
  ) {
    return tasks;
  }
  return tasks.map((task) =>
    task.id === taskId && task.petId === pet.id && !task.done
      ? { ...task, done: true, doneAt }
      : task,
  );
}

export function getTaskEstimate(task: Pick<Task, 'size'>): number | null {
  return task.size ? TASK_SIZE_MINUTES[task.size] : null;
}

function isTaskMinutes(minutes: number): boolean {
  return Number.isSafeInteger(minutes) && minutes > 0;
}

export function parseTaskMinutes(draft: string): number | null {
  const minutes = Number(draft);
  return /^\d+$/.test(draft.trim()) && isTaskMinutes(minutes) ? minutes : null;
}

export function finishTask<T extends Pick<AllotData, 'tasks' | 'careLogs'>>(
  data: T,
  pet: Pick<Pet, 'id' | 'status'>,
  taskId: string,
  doneAt: string,
  minutes: number | null,
): T {
  if (minutes !== null && !isTaskMinutes(minutes)) return data;
  const task = data.tasks.find((item) => item.id === taskId && item.petId === pet.id && !item.done);
  if (!task) return data;
  const tasks = completeTask(data.tasks, pet, taskId, doneAt);
  if (tasks === data.tasks) return data;
  if (minutes === null) return { ...data, tasks };

  const log: CareLog = {
    id: `care-${doneAt}-${data.careLogs.length}`,
    petId: pet.id,
    minutes,
    timestamp: doneAt,
    taskId: task.id,
    taskTitle: task.title,
  };
  return { ...data, tasks, careLogs: [...data.careLogs, log] };
}

export function getDoneThisWeek(
  tasks: readonly Task[],
  petId: string,
  weekStartDate: string,
  weekEndDate?: string,
): Task[] {
  const start = new Date(weekStartDate);
  const end = getWeekEnd(start, weekEndDate);
  return tasks
    .filter((task) => {
      if (task.petId !== petId || !task.done || !task.doneAt) return false;
      const doneAt = new Date(task.doneAt);
      return doneAt >= start && doneAt < end;
    })
    .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''));
}
