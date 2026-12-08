import type { Pet } from './allotStore';

export interface Task {
  id: string;
  petId: string;
  title: string;
  done: boolean;
  createdAt: string;
  doneAt?: string;
}

export const MAX_OPEN_TASKS = 5;

export function getOpenTasks(tasks: readonly Task[], petId: string): Task[] {
  return tasks.filter((task) => task.petId === petId && !task.done);
}

export function addTask(
  tasks: Task[],
  pet: Pick<Pet, 'id' | 'status'>,
  input: Pick<Task, 'id' | 'title' | 'createdAt'>,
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

export function getDoneThisWeek(
  tasks: readonly Task[],
  petId: string,
  weekStartDate: string,
): Task[] {
  const start = new Date(weekStartDate);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return tasks
    .filter((task) => {
      if (task.petId !== petId || !task.done || !task.doneAt) return false;
      const doneAt = new Date(task.doneAt);
      return doneAt >= start && doneAt < end;
    })
    .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''));
}
