import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  getCourseMediaType,
  getCourseSyncStatus,
  parseCourseDate,
  type CourseCardSyncStatus,
  type CourseMediaType,
  type DashboardCourse,
} from './courseDashboard';

export const COURSE_ORGANIZATION_STORAGE_KEY = 'coursewalk:courseOrganization';

export const COURSE_DIFFICULTY_LEVELS = [1, 2, 3, 4, 5] as const;
export type CourseDifficulty = (typeof COURSE_DIFFICULTY_LEVELS)[number];

export type CourseOrganizationMetadata = {
  favorite: boolean;
  difficulty?: CourseDifficulty;
  tags: string[];
  updatedAt: string;
};

export type CourseOrganizationStore = Record<string, CourseOrganizationMetadata>;

export type CourseDatePreset = 'all' | 'upcoming' | 'past' | 'last30' | 'next30';

export type CourseFilterState = {
  searchTerm: string;
  venues: string[];
  designers: string[];
  datePreset: CourseDatePreset;
  dateFrom: string;
  dateTo: string;
  mediaTypes: CourseMediaType[];
  syncStatuses: CourseCardSyncStatus[];
  favoritesOnly: boolean;
  difficulties: CourseDifficulty[];
  tags: string[];
};

export type CourseFilterOption<T extends string | number = string> = {
  label: string;
  value: T;
  count: number;
};

export type CourseFilterOptions = {
  venues: CourseFilterOption[];
  designers: CourseFilterOption[];
  tags: CourseFilterOption[];
  difficulties: CourseFilterOption<CourseDifficulty>[];
};

export type ApplyCourseFilterContext = {
  pendingCourseIds?: string[];
  failedCourseIds?: string[];
  referenceDate?: Date;
};

export const DEFAULT_COURSE_FILTER_STATE: CourseFilterState = {
  searchTerm: '',
  venues: [],
  designers: [],
  datePreset: 'all',
  dateFrom: '',
  dateTo: '',
  mediaTypes: [],
  syncStatuses: [],
  favoritesOnly: false,
  difficulties: [],
  tags: [],
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const normalizeComparable = (value?: string | number | null) =>
  String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

const isDifficulty = (value: unknown): value is CourseDifficulty =>
  COURSE_DIFFICULTY_LEVELS.includes(Number(value) as CourseDifficulty);

export const createDefaultCourseOrganizationMetadata = (
  updatedAt = new Date().toISOString(),
): CourseOrganizationMetadata => ({
  favorite: false,
  tags: [],
  updatedAt,
});

export const normalizeTags = (tags: unknown[] = []): string[] => {
  const seen = new Set<string>();
  const normalized: string[] = [];

  tags.forEach(tag => {
    const label = String(tag ?? '').trim().replace(/\s+/g, ' ');
    if (!label) return;

    const key = normalizeComparable(label);
    if (seen.has(key)) return;

    seen.add(key);
    normalized.push(label);
  });

  return normalized;
};

export const normalizeCourseOrganizationMetadata = (
  value?: Partial<CourseOrganizationMetadata> | null,
): CourseOrganizationMetadata => ({
  favorite: Boolean(value?.favorite),
  difficulty: isDifficulty(value?.difficulty) ? (Number(value?.difficulty) as CourseDifficulty) : undefined,
  tags: normalizeTags(Array.isArray(value?.tags) ? value?.tags : []),
  updatedAt: typeof value?.updatedAt === 'string' && value.updatedAt ? value.updatedAt : new Date().toISOString(),
});

export const createCourseFingerprint = (course?: DashboardCourse) => {
  const parts = [
    course?.name,
    course?.date,
    course?.venue,
    course?.courseDesigner,
  ].map(normalizeComparable);
  const hasValue = parts.some(Boolean);

  return hasValue ? `fingerprint:${parts.join('|')}` : undefined;
};

export const getCourseOrganizationKeys = (course?: DashboardCourse) => {
  const keys: string[] = [];
  const courseId = course?._id ? String(course._id).trim() : '';
  const fingerprint = createCourseFingerprint(course);

  if (courseId) keys.push(`id:${courseId}`);
  if (fingerprint && !keys.includes(fingerprint)) keys.push(fingerprint);

  return keys;
};

export const getCourseOrganizationMetadata = (
  course?: DashboardCourse,
  store: CourseOrganizationStore = {},
): CourseOrganizationMetadata => {
  const keys = getCourseOrganizationKeys(course);
  const found = keys.map(key => store[key]).find(Boolean);

  return normalizeCourseOrganizationMetadata(found);
};

export const upsertCourseOrganizationMetadata = (
  store: CourseOrganizationStore,
  course: DashboardCourse,
  metadata: Partial<CourseOrganizationMetadata>,
): CourseOrganizationStore => {
  const normalized = normalizeCourseOrganizationMetadata({
    ...metadata,
    updatedAt: metadata.updatedAt || new Date().toISOString(),
  });
  const keys = getCourseOrganizationKeys(course);

  if (!keys.length) return store;

  return keys.reduce<CourseOrganizationStore>(
    (next, key) => ({
      ...next,
      [key]: normalized,
    }),
    { ...store },
  );
};

export const loadCourseOrganizationStore = async (): Promise<CourseOrganizationStore> => {
  const raw = await AsyncStorage.getItem(COURSE_ORGANIZATION_STORAGE_KEY);
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    return Object.entries(parsed).reduce<CourseOrganizationStore>((next, [key, value]) => {
      next[key] = normalizeCourseOrganizationMetadata(value as Partial<CourseOrganizationMetadata>);
      return next;
    }, {});
  } catch {
    return {};
  }
};

export const saveCourseOrganizationStore = async (store: CourseOrganizationStore) => {
  await AsyncStorage.setItem(COURSE_ORGANIZATION_STORAGE_KEY, JSON.stringify(store));
};

export const saveCourseOrganizationForCourse = async (
  course: DashboardCourse,
  metadata: Partial<CourseOrganizationMetadata>,
  currentStore?: CourseOrganizationStore,
) => {
  const store = currentStore ?? (await loadCourseOrganizationStore());
  const next = upsertCourseOrganizationMetadata(store, course, metadata);
  await saveCourseOrganizationStore(next);
  return next;
};

const addGroupedOption = (
  map: Map<string, CourseFilterOption>,
  value?: string,
) => {
  const label = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!label) return;

  const key = normalizeComparable(label);
  const existing = map.get(key);

  if (!existing) {
    map.set(key, { label, value: label, count: 1 });
    return;
  }

  existing.count += 1;
};

const sortOptions = <T extends string | number>(options: CourseFilterOption<T>[]) =>
  options.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return String(a.label).localeCompare(String(b.label));
  });

export const filterCourseFilterOptions = <T extends string | number>(
  options: CourseFilterOption<T>[] = [],
  searchTerm = '',
) => {
  const query = normalizeComparable(searchTerm);
  if (!query) return options;

  return options.filter(
    option =>
      normalizeComparable(option.label).includes(query) ||
      normalizeComparable(option.value).includes(query),
  );
};

export const getRecentOrganizationTags = (
  store: CourseOrganizationStore = {},
  limit = 10,
) => {
  const tagMap = new Map<string, { label: string; count: number; updatedAt: string }>();

  Object.values(store).forEach(metadata => {
    metadata.tags.forEach(tag => {
      const key = normalizeComparable(tag);
      const existing = tagMap.get(key);
      if (!existing) {
        tagMap.set(key, {
          label: tag,
          count: 1,
          updatedAt: metadata.updatedAt,
        });
        return;
      }

      existing.count += 1;
      if (metadata.updatedAt > existing.updatedAt) {
        existing.updatedAt = metadata.updatedAt;
        existing.label = tag;
      }
    });
  });

  return Array.from(tagMap.values())
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if (b.updatedAt !== a.updatedAt) return b.updatedAt.localeCompare(a.updatedAt);
      return a.label.localeCompare(b.label);
    })
    .slice(0, limit)
    .map(item => item.label);
};

export const deriveCourseFilterOptions = (
  courses: DashboardCourse[] = [],
  organizationStore: CourseOrganizationStore = {},
): CourseFilterOptions => {
  const venueMap = new Map<string, CourseFilterOption>();
  const designerMap = new Map<string, CourseFilterOption>();
  const tagMap = new Map<string, CourseFilterOption>();
  const difficultyMap = new Map<CourseDifficulty, CourseFilterOption<CourseDifficulty>>();

  courses.forEach(course => {
    addGroupedOption(venueMap, course.venue);
    addGroupedOption(designerMap, course.courseDesigner);

    const metadata = getCourseOrganizationMetadata(course, organizationStore);
    metadata.tags.forEach(tag => addGroupedOption(tagMap, tag));

    if (metadata.difficulty) {
      const existing = difficultyMap.get(metadata.difficulty);
      difficultyMap.set(metadata.difficulty, {
        label: `Level ${metadata.difficulty}`,
        value: metadata.difficulty,
        count: (existing?.count || 0) + 1,
      });
    }
  });

  return {
    venues: sortOptions(Array.from(venueMap.values())),
    designers: sortOptions(Array.from(designerMap.values())),
    tags: sortOptions(Array.from(tagMap.values())),
    difficulties: COURSE_DIFFICULTY_LEVELS.map(level => ({
      label: `Level ${level}`,
      value: level,
      count: difficultyMap.get(level)?.count || 0,
    })),
  };
};

const matchesStringOptions = (value: string | undefined, selected: string[]) => {
  if (!selected.length) return true;
  const normalizedValue = normalizeComparable(value);
  return selected.some(item => normalizeComparable(item) === normalizedValue);
};

const matchesTagOptions = (courseTags: string[], selectedTags: string[]) => {
  if (!selectedTags.length) return true;

  const courseTagKeys = new Set(courseTags.map(normalizeComparable));
  return selectedTags.some(tag => courseTagKeys.has(normalizeComparable(tag)));
};

const getDateWindow = (
  filters: CourseFilterState,
  referenceDate: Date,
) => {
  const fromBoundary = parseCourseDate(filters.dateFrom);
  const toBoundary = parseCourseDate(filters.dateTo);
  const hasCustomRange = fromBoundary !== undefined || toBoundary !== undefined;

  if (hasCustomRange) {
    const from = fromBoundary === undefined ? undefined : new Date(fromBoundary).setHours(0, 0, 0, 0);
    const to = toBoundary === undefined ? undefined : new Date(toBoundary).setHours(23, 59, 59, 999);
    return { from, to, active: true };
  }

  if (filters.datePreset === 'all') return { active: false };

  const todayStart = new Date(referenceDate);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setHours(23, 59, 59, 999);

  if (filters.datePreset === 'upcoming') {
    return { from: todayStart.getTime(), active: true };
  }

  if (filters.datePreset === 'past') {
    return { to: todayStart.getTime() - 1, active: true };
  }

  if (filters.datePreset === 'last30') {
    return { from: todayStart.getTime() - 30 * MS_PER_DAY, to: todayEnd.getTime(), active: true };
  }

  return { from: todayStart.getTime(), to: todayEnd.getTime() + 30 * MS_PER_DAY, active: true };
};

const matchesDateFilter = (
  course: DashboardCourse,
  filters: CourseFilterState,
  referenceDate: Date,
) => {
  const window = getDateWindow(filters, referenceDate);
  if (!window.active) return true;

  const timestamp = parseCourseDate(course.date);
  if (timestamp === undefined) return false;
  if (window.from !== undefined && timestamp < window.from) return false;
  if (window.to !== undefined && timestamp > window.to) return false;

  return true;
};

export const applyCourseFilters = <T extends DashboardCourse>(
  courses: T[] = [],
  filters: CourseFilterState = DEFAULT_COURSE_FILTER_STATE,
  organizationStore: CourseOrganizationStore = {},
  context: ApplyCourseFilterContext = {},
): T[] => {
  const normalizedSearch = normalizeComparable(filters.searchTerm);
  const referenceDate = context.referenceDate || new Date();

  return courses.filter(course => {
    const metadata = getCourseOrganizationMetadata(course, organizationStore);
    const syncStatus = getCourseSyncStatus(
      course,
      context.pendingCourseIds || [],
      context.failedCourseIds || [],
    );
    const mediaType = getCourseMediaType(course.courseImage);

    const matchesSearch =
      !normalizedSearch ||
      [
        course.name,
        course.venue,
        course.date,
        course.courseDesigner,
        metadata.difficulty ? `Level ${metadata.difficulty}` : '',
        ...metadata.tags,
      ]
        .filter(Boolean)
        .some(value => normalizeComparable(value).includes(normalizedSearch));

    return (
      matchesSearch &&
      matchesStringOptions(course.venue, filters.venues) &&
      matchesStringOptions(course.courseDesigner, filters.designers) &&
      matchesDateFilter(course, filters, referenceDate) &&
      (!filters.mediaTypes.length || filters.mediaTypes.includes(mediaType)) &&
      (!filters.syncStatuses.length || filters.syncStatuses.includes(syncStatus)) &&
      (!filters.favoritesOnly || metadata.favorite) &&
      (!filters.difficulties.length ||
        (metadata.difficulty !== undefined && filters.difficulties.includes(metadata.difficulty))) &&
      matchesTagOptions(metadata.tags, filters.tags)
    );
  });
};

export const countActiveCourseFilters = (
  filters: CourseFilterState = DEFAULT_COURSE_FILTER_STATE,
) => {
  let count = 0;

  if (filters.searchTerm.trim()) count += 1;
  if (filters.venues.length) count += 1;
  if (filters.designers.length) count += 1;
  if (filters.datePreset !== 'all' || filters.dateFrom || filters.dateTo) count += 1;
  if (filters.mediaTypes.length) count += 1;
  if (filters.syncStatuses.length) count += 1;
  if (filters.favoritesOnly) count += 1;
  if (filters.difficulties.length) count += 1;
  if (filters.tags.length) count += 1;

  return count;
};

export const hasActiveCourseFilters = (filters: CourseFilterState) =>
  countActiveCourseFilters(filters) > 0;

export const toggleFilterValue = <T extends string | number>(values: T[], value: T) => {
  const key = normalizeComparable(value);
  const exists = values.some(item => normalizeComparable(item) === key);

  return exists
    ? values.filter(item => normalizeComparable(item) !== key)
    : [...values, value];
};
