import type { TrainingDiaryStore } from './trainingDiary';

export type ProfilePresentationUser = {
  email?: string | null;
  firstname?: string | null;
  lastname?: string | null;
  phone?: string | null;
  about?: string | null;
  achievement?: string | null;
  skill?: string | null;
  goal?: string | null;
  image?: string | null;
};

export type ProfileCompletionItem = {
  key: string;
  label: string;
  completed: boolean;
};

const NULLISH_TEXT = new Set(['null', 'undefined', 'none', 'n/a']);

export const cleanProfileText = (value?: string | null) => {
  const text = String(value ?? '').trim();
  return NULLISH_TEXT.has(text.toLowerCase()) ? '' : text;
};

export const splitProfileLines = (value?: string | null) =>
  cleanProfileText(value)
    .split(/\r?\n|,/)
    .map(item => item.trim())
    .filter(Boolean)
    .filter((item, index, items) => {
      const normalized = item.toLowerCase();
      return items.findIndex(candidate => candidate.toLowerCase() === normalized) === index;
    });

export const getProfileDisplayName = (user?: ProfilePresentationUser | null) => {
  const name = [cleanProfileText(user?.firstname), cleanProfileText(user?.lastname)]
    .filter(Boolean)
    .join(' ')
    .trim();

  return name || 'Course Walk Rider';
};

export const getProfileInitials = (user?: ProfilePresentationUser | null) => {
  const nameParts = [cleanProfileText(user?.firstname), cleanProfileText(user?.lastname)]
    .filter(Boolean)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean);

  if (!nameParts.length) return 'CW';
  return nameParts.slice(0, 2).map(part => part[0]?.toUpperCase()).join('');
};

export const getProfileCompletionItems = (
  user?: ProfilePresentationUser | null,
): ProfileCompletionItem[] => [
  {
    key: 'photo',
    label: 'Photo',
    completed: Boolean(cleanProfileText(user?.image)),
  },
  {
    key: 'name',
    label: 'Name',
    completed: Boolean(cleanProfileText(user?.firstname) && cleanProfileText(user?.lastname)),
  },
  {
    key: 'bio',
    label: 'Bio',
    completed: Boolean(cleanProfileText(user?.about)),
  },
  {
    key: 'goals',
    label: 'Goals',
    completed: splitProfileLines(user?.goal).length > 0,
  },
  {
    key: 'skills',
    label: 'Skills',
    completed: splitProfileLines(user?.skill).length > 0,
  },
  {
    key: 'achievements',
    label: 'Achievements',
    completed: splitProfileLines(user?.achievement).length > 0,
  },
  {
    key: 'contact',
    label: 'Contact',
    completed: Boolean(cleanProfileText(user?.email) || cleanProfileText(user?.phone)),
  },
];

export const getProfileCompletion = (user?: ProfilePresentationUser | null) => {
  const items = getProfileCompletionItems(user);
  const completed = items.filter(item => item.completed).length;

  return {
    items,
    completed,
    total: items.length,
    percent: items.length ? Math.round((completed / items.length) * 100) : 0,
    remainingLabels: items.filter(item => !item.completed).map(item => item.label),
  };
};

export const countTrainingDiaryAttempts = (store: TrainingDiaryStore = {}) =>
  Object.values(store).reduce((sum, attempts) => sum + (attempts?.length || 0), 0);
