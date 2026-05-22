import {
  getCourseMediaType,
  getCoursePdfStatus,
  getCourseSyncStatus,
  getDashboardTotals,
  getFavoriteVenues,
  getOfflineSyncDisplayState,
  getRecentCourses,
  getUpcomingCourses,
  parseCourseDate,
} from '../app/utils/courseDashboard';

describe('course dashboard helpers', () => {
  const courses = [
    {
      _id: 'old',
      name: 'Old Course',
      date: 'Mon Jan 01 2024',
      venue: 'Arena A',
      courseImage: 'file://old.jpg',
      obstacles: [{ fenceType: 'Vertical' }],
    },
    {
      _id: 'soon',
      name: 'Soon Course',
      date: 'Mon Jun 01 2026',
      venue: 'arena a',
      courseImage: 'file://soon.mp4',
      obstacles: [{}, {}],
    },
    {
      _id: 'later',
      name: 'Later Course',
      date: 'Mon Jul 06 2026',
      venue: 'Arena B',
      courseImage: '',
      obstacles: [],
    },
    {
      _id: 'invalid',
      name: 'Invalid Date',
      date: 'not a real date',
      venue: 'Arena C',
      obstacles: [{}],
    },
  ];

  it('parses valid dates and rejects invalid dates', () => {
    expect(parseCourseDate('Mon Jan 01 2026')).toEqual(expect.any(Number));
    expect(parseCourseDate('not a real date')).toBeUndefined();
  });

  it('sorts recent courses by latest parsed date and keeps invalid dates last', () => {
    const recent = getRecentCourses(courses);
    expect(recent.map(course => course._id)).toEqual(['later', 'soon', 'old', 'invalid']);
  });

  it('returns upcoming courses only from the reference date forward', () => {
    const upcoming = getUpcomingCourses(courses, new Date('2026-05-20T10:00:00.000Z'));
    expect(upcoming.map(course => course._id)).toEqual(['soon', 'later']);
  });

  it('groups favorite venues case-insensitively and ranks by course count', () => {
    const venues = getFavoriteVenues(courses);
    expect(venues[0]).toMatchObject({ name: 'arena a', count: 2 });
    expect(venues[1]).toMatchObject({ name: 'Arena B', count: 1 });
  });

  it('detects course media type from image/video/empty values', () => {
    expect(getCourseMediaType('file://clip.mp4')).toBe('Video');
    expect(getCourseMediaType('content://media/external/images/12')).toBe('Image');
    expect(getCourseMediaType('')).toBe('No media');
  });

  it('derives course card sync status from queued ids, local ids, and comments', () => {
    expect(getCourseSyncStatus({ _id: 'course-1' }, ['course-1'])).toBe('pending');
    expect(getCourseSyncStatus({ _id: 'course-2' }, [], ['course-2'])).toBe('failed');
    expect(getCourseSyncStatus({ _id: 'local_123' })).toBe('pending');
    expect(getCourseSyncStatus({ _id: 'course-3', reviewComments: [{ pending: true }] })).toBe('pending');
    expect(getCourseSyncStatus({ _id: 'course-4', reviewComments: [{ pending: false }] })).toBe('synced');
  });

  it('derives PDF/share status without requiring new backend fields', () => {
    expect(getCoursePdfStatus({ _id: 'course-1' })).toBe('PDF ready');
    expect(getCoursePdfStatus({ _id: 'course-2', sharedAt: '2026-01-01T10:00:00.000Z' })).toBe('Shared');
  });

  it('counts dashboard totals from courses and obstacles', () => {
    expect(getDashboardTotals(courses)).toEqual({
      totalCourses: 4,
      totalObstacles: 4,
    });
  });

  it('formats pending offline sync display state', () => {
    expect(getOfflineSyncDisplayState({ pendingCount: 3 })).toMatchObject({
      label: '3 changes pending',
      tone: 'pending',
      primaryActionLabel: 'Sync now',
    });
  });

  it('formats recent synced state as relative time', () => {
    expect(
      getOfflineSyncDisplayState({
        lastSuccessAt: '2026-05-20T10:00:00.000Z',
        referenceDate: new Date('2026-05-20T10:02:15.000Z'),
      }),
    ).toMatchObject({
      label: 'Synced 2 min ago',
      tone: 'synced',
      lastSyncedLabel: 'Synced 2 min ago',
    });
  });

  it('prefers failed item copy when sync has failed or dead letters exist', () => {
    expect(getOfflineSyncDisplayState({ deadLetterCount: 2 })).toMatchObject({
      label: 'Retry failed items',
      tone: 'failed',
      primaryActionLabel: 'Retry failed items',
    });
    expect(getOfflineSyncDisplayState({ syncError: 'Sync failed' })).toMatchObject({
      label: 'Retry failed items',
      tone: 'failed',
      primaryActionLabel: 'Retry sync',
    });
  });

  it('formats ready sync state when there is no sync history', () => {
    expect(getOfflineSyncDisplayState({})).toMatchObject({
      label: 'Ready to sync',
      tone: 'idle',
      primaryActionLabel: 'Sync now',
      lastSyncedLabel: 'Never synced',
    });
  });
});
