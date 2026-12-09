import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_CHECK_IN_DAY,
  type CheckInDay,
  DEFAULT_PAW_WEIGHT,
  getDayOfWeek,
  getShares,
  getWeekStart,
  PAW_WEIGHTS,
  type PawWeight,
} from './care';
import { recordHistoryNames } from './history';
import type { Task } from './tasks';
import {
  getCurrentWeekSettings,
  getWeekRecord,
  MAX_ACTIVE_PETS,
  snapshotPlan,
  syncCurrentWeek,
} from './weekPlan';

export { MAX_ACTIVE_PETS } from './weekPlan';

import type { AppearancePreference, CompanionTheme } from './themes/types';
import type { CompanionIcon } from './themes/minimal';

export const defaultThemeSettings = { appearance: 'system', companionTheme: 'pets' } as const;

export type Animal = 'lion' | 'fox' | 'panda' | 'sloth' | 'owl';

export interface Settings {
  appearance: AppearancePreference;
  companionTheme: CompanionTheme;
  weeklyHours: number;
  weekStartDate: string;
  weekEndDate?: string;
  checkInDay: CheckInDay;
  checkInDayStartsOn?: string;
  pendingCheckInDay?: { day: CheckInDay; startsOn: string };
}

export interface Pet {
  id: string;
  name: string;
  plantName?: string;
  animal: Animal;
  icon?: CompanionIcon;
  lifeArea: string;
  status: 'active' | 'hibernating' | 'graduated';
  graduatedAt?: string;
  weight: PawWeight;
  createdAt: string;
}

export interface CareLog {
  id: string;
  petId: string;
  minutes: number;
  timestamp: string;
  taskId?: string;
  taskTitle?: string;
  petName?: string;
}

export type PetIdentity = Pick<Pet, 'name' | 'plantName' | 'animal' | 'lifeArea' | 'icon'>;

export interface WeekRecord {
  weekStartDate: string;
  weekEndDate?: string;
  weeklyHours: number;
  plannedMinutes: Record<string, number>;
  checkInDone: boolean;
  preservePlan?: true;
  petDetails?: Record<string, PetIdentity>;
}

export interface AllotData {
  settings: Settings;
  pets: Pet[];
  careLogs: CareLog[];
  tasks: Task[];
  weekRecords: WeekRecord[];
  nextWeekPlan?: { weekStartDate: string; pets: Pet[] };
  setupComplete: true;
}

const STORAGE_KEY = 'allot:v1';
export const PET_LIMIT_MESSAGE = 'Your hands are full. Hibernate a pet to make room.';
export const MIN_WEEKLY_HOURS = 1;
export const MAX_WEEKLY_HOURS = 60;
export const DEFAULT_WEEKLY_HOURS = 10;

export function createSetupData(
  weeklyHours: number,
  pets: Pet[],
  now: Date,
  companionTheme: CompanionTheme = 'pets',
): AllotData {
  const settings = {
    ...defaultThemeSettings,
    companionTheme,
    weeklyHours,
    checkInDay: DEFAULT_CHECK_IN_DAY,
    weekStartDate: getWeekStart(now, DEFAULT_CHECK_IN_DAY).toISOString(),
  };
  return {
    settings,
    pets,
    careLogs: [],
    tasks: [],
    weekRecords: [snapshotPlan(settings, pets)],
    setupComplete: true,
  };
}

export function createDemoData(now: Date): AllotData {
  const monday = getWeekStart(now, DEFAULT_CHECK_IN_DAY);
  const settings = {
    ...defaultThemeSettings,
    weeklyHours: 15,
    checkInDay: DEFAULT_CHECK_IN_DAY,
    weekStartDate: monday.toISOString(),
  };
  const createdAt = settings.weekStartDate;
  const pets: Pet[] = [
    {
      id: 'leo',
      name: 'Leo',
      animal: 'lion',
      lifeArea: 'Career / applications',
      status: 'active',
      weight: 4,
      createdAt,
    },
    {
      id: 'pip',
      name: 'Pip',
      animal: 'fox',
      lifeArea: 'LeetCode',
      status: 'active',
      weight: DEFAULT_PAW_WEIGHT,
      createdAt,
    },
    {
      id: 'bao',
      name: 'Bao',
      animal: 'panda',
      lifeArea: 'Personal projects',
      status: 'active',
      weight: DEFAULT_PAW_WEIGHT,
      createdAt,
    },
    {
      id: 'sol',
      name: 'Sol',
      animal: 'sloth',
      lifeArea: 'Rest & sanity',
      status: 'hibernating',
      weight: DEFAULT_PAW_WEIGHT,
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
  return {
    settings,
    pets,
    careLogs,
    tasks: [],
    weekRecords: [snapshotPlan(settings, pets)],
    setupComplete: true,
  };
}

export async function saveAllot(input: AllotData, now: Date): Promise<AllotData> {
  const data = syncCurrentWeek(input, now);
  const { weeklyHours } = data.settings;
  if (
    !Number.isInteger(weeklyHours) ||
    weeklyHours < MIN_WEEKLY_HOURS ||
    weeklyHours > MAX_WEEKLY_HOURS
  ) {
    throw new Error('Choose between 1 and 60 weekly hours.');
  }
  if (data.pets.filter((pet) => pet.status === 'active').length > MAX_ACTIVE_PETS) {
    throw new Error('The pen has room for up to five active pets.');
  }
  if (data.pets.some((pet) => !PAW_WEIGHTS.includes(pet.weight))) {
    throw new Error('Choose between one and five paws for each pet.');
  }
  const withHistory = recordHistoryNames(data, input.weekRecords);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(withHistory));
  return withHistory;
}

export async function loadAllot(now: Date): Promise<AllotData | null> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (stored === null) return null;

  type StoredPet = Omit<Pet, 'weight'> & { weight?: PawWeight; isLead?: boolean };
  type StoredWeek = WeekRecord & { leadPetId?: string | null };
  const data: Omit<
    AllotData,
    'settings' | 'setupComplete' | 'pets' | 'weekRecords' | 'tasks' | 'nextWeekPlan'
  > & {
    settings: Omit<Settings, 'checkInDay' | 'appearance' | 'companionTheme'> &
      Partial<Pick<Settings, 'checkInDay' | 'appearance' | 'companionTheme'>>;
    tasks?: Task[];
    setupComplete?: true;
    pets: StoredPet[];
    weekRecords?: StoredWeek[];
    nextWeekPlan?: { weekStartDate: string; pets: StoredPet[] };
  } = JSON.parse(stored);
  const migratePet = ({ isLead: _ignored, weight, ...pet }: StoredPet): Pet => ({
    ...pet,
    plantName: pet.plantName ?? '',
    weight: weight ?? DEFAULT_PAW_WEIGHT,
  });
  const migrateWeek = ({ leadPetId: _ignored, ...record }: StoredWeek): WeekRecord => record;
  const needsPetMigration = (pet: StoredPet) =>
    'isLead' in pet || pet.weight == null || pet.plantName == null;
  const savedSettings = {
    ...data.settings,
    checkInDay: data.settings.checkInDay ?? DEFAULT_CHECK_IN_DAY,
    appearance: data.settings.appearance ?? defaultThemeSettings.appearance,
    companionTheme: data.settings.companionTheme ?? defaultThemeSettings.companionTheme,
  };
  const settings = getCurrentWeekSettings(savedSettings, now);
  const { weekStartDate } = settings;
  const updated: AllotData = {
    ...data,
    settings,
    pets: data.pets.map(migratePet),
    nextWeekPlan: data.nextWeekPlan && {
      ...data.nextWeekPlan,
      pets: data.nextWeekPlan.pets.map(migratePet),
    },
    weekRecords: data.weekRecords?.map(migrateWeek) ?? [],
    tasks: data.tasks ?? [],
    setupComplete: true,
  };
  if (
    !data.setupComplete ||
    data.tasks == null ||
    data.settings.checkInDay !== settings.checkInDay ||
    data.settings.appearance !== settings.appearance ||
    data.settings.companionTheme !== settings.companionTheme ||
    data.settings.weekStartDate !== weekStartDate ||
    data.settings.weekEndDate !== settings.weekEndDate ||
    !getWeekRecord(updated.weekRecords, weekStartDate) ||
    data.pets.some(needsPetMigration) ||
    data.nextWeekPlan?.pets.some(needsPetMigration) ||
    data.weekRecords?.some((record) => 'leadPetId' in record)
  ) {
    return saveAllot(updated, now);
  }
  return updated;
}
