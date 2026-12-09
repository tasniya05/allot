import { describe, expect, it } from 'vitest';

import {
  addTask,
  completeTask,
  finishTask,
  getDoneThisWeek,
  getOpenTasks,
  getTaskEstimate,
  getTaskTime,
  parseTaskMinutes,
  type Task,
} from '../tasks';
import { makeLog, makePet, weekStartDate } from './fixtures';

describe('getTaskTime', () => {
  it('sums only logs linked to the task, including logs from earlier weeks', () => {
    const logs = [
      { ...makeLog('owl', 30, new Date(2025, 0, 31)), taskId: 'task-1' },
      { ...makeLog('owl', 45), taskId: 'task-1' },
      { ...makeLog('owl', 60), taskId: 'task-2' },
      makeLog('owl', 120),
    ];
    expect(getTaskTime('task-1', logs)).toBe(75);
    expect(getTaskTime('task-2', logs)).toBe(60);
    expect(getTaskTime('never-logged', logs)).toBe(0);
  });

  it('returns zero for an empty log', () => {
    expect(getTaskTime('task-1', [])).toBe(0);
  });
});

const owl = makePet('owl');
const fox = makePet('fox');
const sleeping = { ...owl, status: 'hibernating' as const };
const input = (id: string, title = `Task ${id}`) => ({ id, title, createdAt: weekStartDate });

describe('task finish time', () => {
  it('uses the full size estimate as the suggested amount, or no suggestion for an unsized task', () => {
    expect(getTaskEstimate({ size: 'S' })).toBe(30);
    expect(getTaskEstimate({ size: 'M' })).toBe(60);
    expect(getTaskEstimate({ size: 'L' })).toBe(120);
    expect(getTaskEstimate({})).toBeNull();
  });

  it('accepts only positive whole minutes', () => {
    expect(parseTaskMinutes(' 45 ')).toBe(45);
    for (const draft of ['', '0', '-2', '1.5', '4m', '1e2', '9007199254740992']) {
      expect(parseTaskMinutes(draft)).toBeNull();
    }
  });

  it('appends only the additional minutes, links them, and completes the task in one update', () => {
    const title = 'Complete Java tutorial 4';
    const existing = { ...makeLog('owl', 45), taskId: '1' };
    const data = { tasks: addTask([], owl, input('1', title)), careLogs: [existing] };
    const next = finishTask(data, owl, '1', weekStartDate, 30);
    expect(data.tasks[0].done).toBe(false);
    expect(data.careLogs).toEqual([existing]);
    expect(next.tasks[0]).toMatchObject({ done: true, doneAt: weekStartDate });
    expect(next.careLogs[0]).toBe(existing);
    expect(next.careLogs[1]).toEqual({
      id: `care-${weekStartDate}-1`,
      petId: owl.id,
      minutes: 30,
      timestamp: weekStartDate,
      taskId: '1',
      taskTitle: title,
    });
    expect(getTaskTime('1', next.careLogs)).toBe(75);
    expect(finishTask(next, owl, '1', weekStartDate, 30)).toBe(next);
  });

  it('can finish without changing the log and rejects unavailable tasks or invalid minutes', () => {
    const data = { tasks: addTask([], owl, input('1')), careLogs: [makeLog('owl', 45)] };
    const next = finishTask(data, owl, '1', weekStartDate, null);
    expect(next.tasks[0]).toMatchObject({ done: true, doneAt: weekStartDate });
    expect(next.careLogs).toBe(data.careLogs);
    expect(finishTask(data, sleeping, '1', weekStartDate, 15)).toBe(data);
    expect(finishTask(data, fox, '1', weekStartDate, 15)).toBe(data);
    expect(finishTask(data, owl, 'missing', weekStartDate, 15)).toBe(data);
    expect(finishTask(data, owl, '1', weekStartDate, 0)).toBe(data);
    expect(finishTask(data, owl, '1', weekStartDate, 1.5)).toBe(data);
  });
});

describe('pet tasks', () => {
  it('adds trimmed tasks without mutating the list and shows the earliest open task first', () => {
    const before = addTask([], owl, input('1', '  Complete Java tutorial 4  '));
    const mixed = addTask(addTask(before, fox, input('2')), owl, input('3'));
    expect(before).toEqual([
      { ...input('1', 'Complete Java tutorial 4'), petId: owl.id, done: false },
    ]);
    expect(getOpenTasks(mixed, owl.id).map((task) => task.id)).toEqual(['1', '3']);
    expect(addTask(mixed, owl, input('4', '  '))).toBe(mixed);
  });

  it('keeps the optional size when adding and completing a task', () => {
    const tasks = addTask([], owl, { ...input('1'), size: 'M' });
    expect(tasks[0].size).toBe('M');
    expect(completeTask(tasks, owl, '1', weekStartDate)[0].size).toBe('M');
  });

  it('allows five open tasks per pet and makes room when one is completed', () => {
    const full = ['1', '2', '3', '4', '5'].reduce<Task[]>(
      (tasks, id) => addTask(tasks, owl, input(id)),
      [],
    );
    expect(getOpenTasks(full, owl.id)).toHaveLength(5);
    expect(addTask(full, owl, input('6'))).toBe(full);
    expect(addTask(full, fox, input('6'))).toHaveLength(6);
    const after = completeTask(full, owl, '1', weekStartDate);
    expect(full[0].done).toBe(false);
    expect(after[0]).toMatchObject({ id: '1', done: true, doneAt: weekStartDate });
    expect(addTask(after, owl, input('6'))).toHaveLength(6);
    expect(completeTask(after, owl, '1', new Date(2025, 1, 5).toISOString())).toBe(after);
    expect(completeTask(after, fox, '2', weekStartDate)).toBe(after);
  });

  it('keeps sleeping tasks visible without allowing edits to their state', () => {
    const tasks = addTask([], owl, input('1'));
    expect(getOpenTasks(tasks, sleeping.id)).toEqual(tasks);
    expect(addTask(tasks, sleeping, input('2'))).toBe(tasks);
    expect(completeTask(tasks, sleeping, '1', weekStartDate)).toBe(tasks);
    expect(getOpenTasks(tasks, owl.id)).toEqual(tasks);
  });

  it('shows only this pet’s completions from Monday through Sunday, latest first', () => {
    const dates = [
      new Date(2025, 1, 2, 23, 59),
      new Date(2025, 1, 3),
      new Date(2025, 1, 9, 23, 59),
      new Date(2025, 1, 10),
    ];
    const tasks = dates.reduce<Task[]>((items, date, i) => {
      const id = String(i);
      return completeTask(addTask(items, owl, input(id)), owl, id, date.toISOString());
    }, []);
    const mixed = completeTask(
      addTask(addTask(tasks, owl, input('open')), fox, input('other')),
      fox,
      'other',
      weekStartDate,
    );
    expect(getDoneThisWeek(mixed, owl.id, weekStartDate).map((task) => task.id)).toEqual([
      '2',
      '1',
    ]);
    expect(getDoneThisWeek(mixed, owl.id, dates[3].toISOString()).map((task) => task.id)).toEqual([
      '3',
    ]);
  });
});
