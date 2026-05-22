import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DashboardCourse } from './courseDashboard';

export const TRAINING_DIARY_STORAGE_KEY = 'coursewalk:trainingDiary';

export type TrainingDiaryAttempt = {
  id: string;
  courseId?: string;
  courseFingerprint?: string;
  attemptedAt: string;
  actualTimeSeconds: number;
  faults: number;
  refusals: number;
  notes: string;
  improved: string;
  nextWork: string;
  createdAt: string;
  updatedAt: string;
};

export type TrainingDiaryDraft = {
  attemptedAt: string;
  actualTimeSeconds: string | number;
  faults: string | number;
  refusals: string | number;
  notes?: string;
  improved?: string;
  nextWork?: string;
};

export type TrainingDiaryStore = Record<string, TrainingDiaryAttempt[]>;

export type TrainingDiaryStats = {
  totalAttempts: number;
  bestTimeSeconds?: number;
  latestAttempt?: TrainingDiaryAttempt;
  averageFaults: number;
  averageRefusals: number;
  timeTrend: number[];
  faultTrend: number[];
};

export type TrainingDiaryValidation = {
  valid: boolean;
  errors: string[];
  value?: Omit<TrainingDiaryAttempt, 'id' | 'courseId' | 'courseFingerprint' | 'createdAt' | 'updatedAt'>;
};

const normalizeComparable = (value?: string | number | null) =>
  String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const createTrainingDiaryId = () =>
  `attempt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const toNumber = (value: string | number) => {
  const normalized = typeof value === 'string' ? value.trim() : value;
  const numberValue = Number(normalized);
  return Number.isFinite(numberValue) ? numberValue : undefined;
};

const toWholeNumber = (value: string | number) => {
  const numberValue = toNumber(value);
  return numberValue !== undefined && Number.isInteger(numberValue) ? numberValue : undefined;
};

const normalizeText = (value?: string) => String(value ?? '').trim();

export const createTrainingDiaryCourseFingerprint = (course?: DashboardCourse) => {
  const parts = [
    course?.name,
    course?.date,
    course?.venue,
    course?.courseDesigner,
  ].map(normalizeComparable);
  const hasValue = parts.some(Boolean);

  return hasValue ? `fingerprint:${parts.join('|')}` : undefined;
};

export const getTrainingDiaryCourseKeys = (course?: DashboardCourse) => {
  const keys: string[] = [];
  const courseId = course?._id ? String(course._id).trim() : '';
  const fingerprint = createTrainingDiaryCourseFingerprint(course);

  if (courseId) keys.push(`id:${courseId}`);
  if (fingerprint && !keys.includes(fingerprint)) keys.push(fingerprint);

  return keys;
};

export const validateTrainingDiaryDraft = (
  draft: TrainingDiaryDraft,
): TrainingDiaryValidation => {
  const errors: string[] = [];
  const attemptedAt = normalizeText(draft.attemptedAt) || new Date().toISOString();
  const attemptedTimestamp = new Date(attemptedAt).getTime();
  const actualTimeSeconds = toNumber(draft.actualTimeSeconds);
  const faults = toWholeNumber(draft.faults);
  const refusals = toWholeNumber(draft.refusals);

  if (!Number.isFinite(attemptedTimestamp)) {
    errors.push('Please enter a valid attempt date.');
  }

  if (actualTimeSeconds === undefined || actualTimeSeconds <= 0) {
    errors.push('Actual time must be a positive number.');
  }

  if (faults === undefined || faults < 0) {
    errors.push('Faults must be a non-negative whole number.');
  }

  if (refusals === undefined || refusals < 0) {
    errors.push('Refusals must be a non-negative whole number.');
  }

  if (errors.length) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    value: {
      attemptedAt: new Date(attemptedTimestamp).toISOString(),
      actualTimeSeconds: Number(actualTimeSeconds?.toFixed(2)),
      faults: faults || 0,
      refusals: refusals || 0,
      notes: normalizeText(draft.notes),
      improved: normalizeText(draft.improved),
      nextWork: normalizeText(draft.nextWork),
    },
  };
};

const normalizeAttempt = (value: unknown): TrainingDiaryAttempt | undefined => {
  if (!isRecord(value)) return undefined;

  const validation = validateTrainingDiaryDraft({
    attemptedAt: String(value.attemptedAt ?? ''),
    actualTimeSeconds: value.actualTimeSeconds as string | number,
    faults: value.faults as string | number,
    refusals: value.refusals as string | number,
    notes: String(value.notes ?? ''),
    improved: String(value.improved ?? ''),
    nextWork: String(value.nextWork ?? ''),
  });

  if (!validation.valid || !validation.value) return undefined;

  return {
    id: typeof value.id === 'string' && value.id ? value.id : createTrainingDiaryId(),
    courseId: typeof value.courseId === 'string' && value.courseId ? value.courseId : undefined,
    courseFingerprint:
      typeof value.courseFingerprint === 'string' && value.courseFingerprint
        ? value.courseFingerprint
        : undefined,
    ...validation.value,
    createdAt:
      typeof value.createdAt === 'string' && Number.isFinite(new Date(value.createdAt).getTime())
        ? value.createdAt
        : validation.value.attemptedAt,
    updatedAt:
      typeof value.updatedAt === 'string' && Number.isFinite(new Date(value.updatedAt).getTime())
        ? value.updatedAt
        : validation.value.attemptedAt,
  };
};

export const sortTrainingDiaryAttempts = (attempts: TrainingDiaryAttempt[] = []) =>
  [...attempts].sort((a, b) => {
    const attemptedDiff = new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime();
    if (attemptedDiff !== 0) return attemptedDiff;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });

export const loadTrainingDiaryStore = async (): Promise<TrainingDiaryStore> => {
  const raw = await AsyncStorage.getItem(TRAINING_DIARY_STORAGE_KEY);
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    if (!isRecord(parsed)) return {};

    return Object.entries(parsed).reduce<TrainingDiaryStore>((next, [key, value]) => {
      if (!Array.isArray(value)) {
        next[key] = [];
        return next;
      }

      next[key] = sortTrainingDiaryAttempts(
        value
          .map(normalizeAttempt)
          .filter((attempt): attempt is TrainingDiaryAttempt => Boolean(attempt)),
      );
      return next;
    }, {});
  } catch {
    return {};
  }
};

export const saveTrainingDiaryStore = async (store: TrainingDiaryStore) => {
  await AsyncStorage.setItem(TRAINING_DIARY_STORAGE_KEY, JSON.stringify(store));
};

export const getTrainingDiaryAttemptsForCourse = (
  course?: DashboardCourse,
  store: TrainingDiaryStore = {},
) => {
  const keys = getTrainingDiaryCourseKeys(course);
  const attempts = keys.flatMap(key => store[key] || []);
  const seen = new Set<string>();

  return sortTrainingDiaryAttempts(
    attempts.filter(attempt => {
      if (seen.has(attempt.id)) return false;
      seen.add(attempt.id);
      return true;
    }),
  );
};

const removeAttemptFromStore = (store: TrainingDiaryStore, attemptId: string) =>
  Object.entries(store).reduce<TrainingDiaryStore>((next, [key, attempts]) => {
    next[key] = (attempts || []).filter(attempt => attempt.id !== attemptId);
    return next;
  }, {});

export const saveTrainingDiaryAttempt = (
  course: DashboardCourse,
  draft: TrainingDiaryDraft,
  store: TrainingDiaryStore = {},
  existingId?: string,
): { store: TrainingDiaryStore; attempt: TrainingDiaryAttempt } => {
  const validation = validateTrainingDiaryDraft(draft);
  if (!validation.valid || !validation.value) {
    throw new Error(validation.errors.join('\n'));
  }

  const keys = getTrainingDiaryCourseKeys(course);
  if (!keys.length) {
    throw new Error('Course is required to save a training diary attempt.');
  }

  const existingAttempt = existingId
    ? Object.values(store)
        .flat()
        .find(attempt => attempt.id === existingId)
    : undefined;
  const now = new Date().toISOString();
  const courseId = course?._id ? String(course._id) : existingAttempt?.courseId;
  const courseFingerprint = createTrainingDiaryCourseFingerprint(course) || existingAttempt?.courseFingerprint;

  const attempt: TrainingDiaryAttempt = {
    id: existingId || createTrainingDiaryId(),
    courseId,
    courseFingerprint,
    ...validation.value,
    createdAt: existingAttempt?.createdAt || now,
    updatedAt: now,
  };

  const withoutAttempt = removeAttemptFromStore(store, attempt.id);
  const next = keys.reduce<TrainingDiaryStore>(
    (current, key) => ({
      ...current,
      [key]: sortTrainingDiaryAttempts([...(current[key] || []), attempt]),
    }),
    withoutAttempt,
  );

  return { store: next, attempt };
};

export const deleteTrainingDiaryAttempt = (
  _course: DashboardCourse,
  attemptId: string,
  store: TrainingDiaryStore = {},
): TrainingDiaryStore => removeAttemptFromStore(store, attemptId);

export const formatTrainingDiaryTime = (seconds?: number) => {
  if (seconds === undefined || !Number.isFinite(seconds)) return 'No time';
  return `${Number(seconds.toFixed(2)).toString()}s`;
};

export const formatTrainingDiaryDate = (value?: string) => {
  if (!value) return 'No date';

  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return 'No date';

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const getTrainingDiaryStats = (
  attempts: TrainingDiaryAttempt[] = [],
): TrainingDiaryStats => {
  const sorted = sortTrainingDiaryAttempts(attempts);
  const totalAttempts = sorted.length;
  const bestTimeSeconds = sorted.reduce<number | undefined>((best, attempt) => {
    if (best === undefined) return attempt.actualTimeSeconds;
    return Math.min(best, attempt.actualTimeSeconds);
  }, undefined);
  const averageFaults = totalAttempts
    ? sorted.reduce((sum, attempt) => sum + attempt.faults, 0) / totalAttempts
    : 0;
  const averageRefusals = totalAttempts
    ? sorted.reduce((sum, attempt) => sum + attempt.refusals, 0) / totalAttempts
    : 0;
  const chronological = [...sorted].reverse().slice(-6);

  return {
    totalAttempts,
    bestTimeSeconds,
    latestAttempt: sorted[0],
    averageFaults: Number(averageFaults.toFixed(1)),
    averageRefusals: Number(averageRefusals.toFixed(1)),
    timeTrend: chronological.map(attempt => attempt.actualTimeSeconds),
    faultTrend: chronological.map(attempt => attempt.faults + attempt.refusals),
  };
};
