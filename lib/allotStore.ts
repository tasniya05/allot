import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  findPetAboveLead,
  getDayOfWeek,
  getShares,
  getWeekStart,
  legacyPawWeight,
  PAW_WEIGHTS,
  type PawWeight,
} from './care';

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
  weight: PawWeight;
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
  setupComplete: true;
}

const STORAGE_KEY = 'allot:v1';
export const MAX_ACTIVE_PETS = 5;
export const PET_LIMIT_MESSAGE = 'Your hands are full. Hibernate a pet to make room.';
export const MIN_WEEKLY_HOURS = 1;
export const MAX_WEEKLY_HOURS = 60;
export const DEFAULT_WEEKLY_HOURS = 10;

export function createSetupData(weeklyHours: number, pets: Pet[], now: Date): AllotData {
  return {
    settings: { weeklyHours, weekStartDate: getWeekStart(now).toISOString() },
    pets,
    careLogs: [],
    setupComplete: true,
  };
}

export function createDemoData(now: Date): AllotData {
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
      weight: legacyPawWeight(true),
      createdAt,
    },
    {
      id: 'pip',
      name: 'Pip',
      animal: 'fox',
      lifeArea: 'LeetCode',
      status: 'active',
      isLead: false,
      weight: legacyPawWeight(false),
      createdAt,
    },
    {
      id: 'bao',
      name: 'Bao',
      animal: 'panda',
      lifeArea: 'Personal projects',
      status: 'active',
      isLead: false,
      weight: legacyPawWeight(false),
      createdAt,
    },
    {
      id: 'sol',
      name: 'Sol',
      animal: 'sloth',
      lifeArea: 'Rest & sanity',
      status: 'hibernating',
      isLead: false,
      weight: legacyPawWeight(false),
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
  return { settings, pets, careLogs, setupComplete: true };
}

export async function saveAllot(data: AllotData): Promise<void> {
  const { weeklyHours } = data.settings;
  if (
    !Number.isInteger(weeklyHours) ||
    weeklyHours < MIN_WEEKLY_HOURS ||
    weeklyHours > MAX_WEEKLY_HOURS
  ) {
    throw new Error('Choose between 1 and 60 weekly hours.');
  }
  if (
    data.pets.filter((pet) => pet.isLead).length > 1 ||
    data.pets.some((pet) => pet.isLead && pet.status !== 'active')
  ) {
    throw new Error('Choose at most one active pet as the lead.');
  }
  if (data.pets.filter((pet) => pet.status === 'active').length > MAX_ACTIVE_PETS) {
    throw new Error('The pen has room for up to five active pets.');
  }
  if (data.pets.some((pet) => !PAW_WEIGHTS.includes(pet.weight))) {
    throw new Error('Choose between one and five paws for each pet.');
  }
  if (findPetAboveLead(data.pets)) {
    throw new Error('The lead needs at least as many paws as every active pet.');
  }
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export async function loadAllot(now: Date): Promise<AllotData | null> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (stored === null) return null;

  type StoredPet = Omit<Pet, 'weight'> & Partial<Pick<Pet, 'weight'>>;
  const data: Omit<AllotData, 'setupComplete' | 'pets'> & {
    setupComplete?: true;
    pets: StoredPet[];
  } = JSON.parse(stored);
  const weekStartDate = getWeekStart(now).toISOString();
  const updated: AllotData = {
    ...data,
    pets: data.pets.map((pet) => ({ ...pet, weight: pet.weight ?? legacyPawWeight(pet.isLead) })),
    setupComplete: true,
    settings: { ...data.settings, weekStartDate },
  };
  if (
    !data.setupComplete ||
    data.settings.weekStartDate !== weekStartDate ||
    data.pets.some((pet) => pet.weight == null)
  ) {
    await saveAllot(updated);
  }
  return updated;
}
