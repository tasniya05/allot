import AsyncStorage from '@react-native-async-storage/async-storage';

import { getDayOfWeek, getShares, getWeekStart } from './care';

export type Animal = 'lion' | 'fox' | 'panda' | 'sloth' | 'owl';

export interface Settings {
  weeklyHours: number;
  weekStartDate: string;
}

export interface Pet {
  id: string;
  name: string;
  animal: Animal;
  lifeArea: string;
  status: 'active' | 'hibernating';
  isLead: boolean;
  createdAt: string;
}

export interface CareLog {
  id: string;
  petId: string;
  minutes: number;
  timestamp: string;
}

export interface AllotData {
  settings: Settings;
  pets: Pet[];
  careLogs: CareLog[];
}

const STORAGE_KEY = 'allot:v1';

function createDemoData(now: Date): AllotData {
  const monday = getWeekStart(now);
  const settings = { weeklyHours: 15, weekStartDate: monday.toISOString() };
  const createdAt = settings.weekStartDate;
  const pets: Pet[] = [
    {
      id: 'leo',
      name: 'Leo',
      animal: 'lion',
      lifeArea: 'Career / applications',
      status: 'active',
      isLead: true,
      createdAt,
    },
    {
      id: 'pip',
      name: 'Pip',
      animal: 'fox',
      lifeArea: 'LeetCode',
      status: 'active',
      isLead: false,
      createdAt,
    },
    {
      id: 'bao',
      name: 'Bao',
      animal: 'panda',
      lifeArea: 'Personal projects',
      status: 'active',
      isLead: false,
      createdAt,
    },
    {
      id: 'sol',
      name: 'Sol',
      animal: 'sloth',
      lifeArea: 'Rest & sanity',
      status: 'hibernating',
      isLead: false,
      createdAt,
    },
  ];
  const shares = getShares(pets, settings.weeklyHours);
  const day = getDayOfWeek(now);
  const careLogs = [
    { petId: 'leo', pace: 1.08 },
    { petId: 'leo', pace: 1.08 },
    { petId: 'pip', pace: 0.68 },
    { petId: 'bao', pace: 0.28 },
  ].map(({ petId, pace }, index): CareLog => ({
    id: `demo-${index}`,
    petId,
    minutes: Math.round((shares[petId] * day * pace) / (petId === 'leo' ? 14 : 7)),
    timestamp: new Date(
      monday.getTime() + ((now.getTime() - monday.getTime()) * (index + 1)) / 5,
    ).toISOString(),
  }));
  return { settings, pets, careLogs };
}

export async function saveAllot(data: AllotData): Promise<void> {
  if (
    data.pets.filter((pet) => pet.isLead).length > 1 ||
    data.pets.some((pet) => pet.isLead && pet.status !== 'active')
  ) {
    throw new Error('Choose at most one active pet as the lead.');
  }
  if (data.pets.filter((pet) => pet.status === 'active').length > 5) {
    throw new Error('The pen has room for up to five active pets.');
  }
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export async function loadAllot(now: Date): Promise<AllotData> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (stored === null) {
    const demo = createDemoData(now);
    await saveAllot(demo);
    return demo;
  }
  const data: AllotData = JSON.parse(stored);
  const weekStartDate = getWeekStart(now).toISOString();
  if (data.settings.weekStartDate === weekStartDate) return data;
  const updated = { ...data, settings: { ...data.settings, weekStartDate } };
  await saveAllot(updated);
  return updated;
}
