import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_COURSE_FILTER_STATE,
  applyCourseFilters,
  countActiveCourseFilters,
  deriveCourseFilterOptions,
  filterCourseFilterOptions,
  getCourseOrganizationMetadata,
  loadCourseOrganizationStore,
  normalizeTags,
  saveCourseOrganizationForCourse,
  toggleFilterValue,
  upsertCourseOrganizationMetadata,
} from '../app/utils/courseFilters';

describe('course filter and organization helpers', () => {
  const courses = [
    {
      _id: 'course-1',
      name: 'Alpha Track',
      date: '2026-06-01',
      venue: 'Arena A',
      courseDesigner: 'Coach Lee',
      courseImage: 'file://alpha.jpg',
      obstacles: [],
    },
    {
      _id: 'course-2',
      name: 'Beta Track',
      date: '2026-04-01',
      venue: 'arena a',
      courseDesigner: 'coach lee',
      courseImage: 'file://beta.mp4',
      obstacles: [],
    },
    {
      _id: 'course-3',
      name: 'Gamma Track',
      date: 'not a date',
      venue: 'Arena B',
      courseDesigner: 'Coach Rana',
      courseImage: '',
      obstacles: [],
    },
  ];

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('groups venue and designer options case-insensitively', () => {
    const options = deriveCourseFilterOptions(courses);

    expect(options.venues[0]).toMatchObject({ label: 'Arena A', count: 2 });
    expect(options.designers[0]).toMatchObject({ label: 'Coach Lee', count: 2 });
  });

  it('filters filter-option lists without applying dashboard search', () => {
    const options = deriveCourseFilterOptions(courses);

    expect(filterCourseFilterOptions(options.venues, 'arena b')).toEqual([
      expect.objectContaining({ label: 'Arena B' }),
    ]);
    expect(filterCourseFilterOptions(options.venues, 'arena')).toHaveLength(2);
    expect(filterCourseFilterOptions(options.venues, '')).toEqual(options.venues);
  });

  it('filters by date presets and custom date ranges', () => {
    const upcoming = applyCourseFilters(
      courses,
      { ...DEFAULT_COURSE_FILTER_STATE, datePreset: 'upcoming' },
      {},
      { referenceDate: new Date('2026-05-20T10:00:00.000Z') },
    );
    expect(upcoming.map(course => course._id)).toEqual(['course-1']);

    const customRange = applyCourseFilters(
      courses,
      {
        ...DEFAULT_COURSE_FILTER_STATE,
        dateFrom: '2026-03-01',
        dateTo: '2026-04-30',
      },
      {},
      { referenceDate: new Date('2026-05-20T10:00:00.000Z') },
    );
    expect(customRange.map(course => course._id)).toEqual(['course-2']);
  });

  it('combines media, sync, favorite, difficulty, and tag filters', () => {
    const store = upsertCourseOrganizationMetadata({}, courses[0], {
      favorite: true,
      difficulty: 3,
      tags: ['Schooling', 'Oxer'],
    });

    const filtered = applyCourseFilters(
      courses,
      {
        ...DEFAULT_COURSE_FILTER_STATE,
        mediaTypes: ['Image'],
        syncStatuses: ['pending'],
        favoritesOnly: true,
        difficulties: [3],
        tags: ['schooling'],
      },
      store,
      { pendingCourseIds: ['course-1'] },
    );

    expect(filtered.map(course => course._id)).toEqual(['course-1']);
  });

  it('handles invalid dates and missing metadata safely', () => {
    const filtered = applyCourseFilters(
      courses,
      { ...DEFAULT_COURSE_FILTER_STATE, datePreset: 'past' },
      {},
      { referenceDate: new Date('2026-05-20T10:00:00.000Z') },
    );

    expect(filtered.map(course => course._id)).toEqual(['course-2']);
  });

  it('normalizes tags and toggles filter values case-insensitively', () => {
    expect(normalizeTags([' Schooling ', 'schooling', 'Pace Work', '', 'Pace   Work'])).toEqual([
      'Schooling',
      'Pace Work',
    ]);

    expect(toggleFilterValue(['Arena A'], 'arena a')).toEqual([]);
    expect(toggleFilterValue(['Arena A'], 'Arena B')).toEqual(['Arena A', 'Arena B']);
  });

  it('counts active filter categories', () => {
    expect(
      countActiveCourseFilters({
        ...DEFAULT_COURSE_FILTER_STATE,
        searchTerm: 'alpha',
        venues: ['Arena A'],
        favoritesOnly: true,
      }),
    ).toBe(3);
  });

  it('persists local organization metadata with fingerprint fallback', async () => {
    await saveCourseOrganizationForCourse(courses[0], {
      favorite: true,
      difficulty: 4,
      tags: ['Favorite Venue'],
    });

    const loaded = await loadCourseOrganizationStore();
    const remappedCourse = {
      ...courses[0],
      _id: 'server-course-1',
    };

    expect(getCourseOrganizationMetadata(remappedCourse, loaded)).toMatchObject({
      favorite: true,
      difficulty: 4,
      tags: ['Favorite Venue'],
    });
  });
});
