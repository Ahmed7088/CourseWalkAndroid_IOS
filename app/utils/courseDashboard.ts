import { hasPendingCoachComments, type CoachCollaborationComment } from './coachCollaboration';

export type CourseMediaType = 'Image' | 'Video' | 'No media';
export type CourseCardSyncStatus = 'synced' | 'pending' | 'failed';
export type CoursePdfStatus = 'PDF ready' | 'Shared';
export type OfflineSyncTone = 'synced' | 'pending' | 'failed' | 'idle';

export type OfflineSyncDisplayState = {
  label: string;
  tone: OfflineSyncTone;
  icon: string;
  primaryActionLabel: 'Sync now' | 'Retry sync' | 'Retry failed items';
  lastSyncedLabel: string;
  statusMessage: string;
};

export type DashboardCourse = {
  _id?: string;
  name?: string;
  date?: string;
  venue?: string;
  courseDesigner?: string;
  courseImage?: string;
  obstacles?: unknown[];
  reviewComments?: Array<Partial<CoachCollaborationComment> | unknown>;
  pdfGeneratedAt?: string;
  pdfPath?: string;
  pdfUrl?: string;
  shared?: boolean;
  sharedAt?: string;
};

export type FavoriteVenue = {
  name: string;
  count: number;
  lastCourseDate?: number;
};

const VIDEO_EXTENSION_PATTERN = /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v)(\?.*)?$/i;
const IMAGE_EXTENSION_PATTERN = /\.(jpg|jpeg|png|gif|webp|heic|heif|bmp)(\?.*)?$/i;

const pluralize = (count: number, singular: string, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;

export const formatRelativeSyncTime = (
  value?: string | null,
  referenceDate = new Date(),
) => {
  if (!value) return 'Never synced';

  const timestamp = new Date(value).getTime();
  const referenceTime = referenceDate.getTime();
  if (!Number.isFinite(timestamp) || !Number.isFinite(referenceTime)) {
    return 'Never synced';
  }

  const elapsedSeconds = Math.max(0, Math.floor((referenceTime - timestamp) / 1000));
  if (elapsedSeconds < 60) return 'Synced just now';

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) return `Synced ${elapsedMinutes} min ago`;

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `Synced ${pluralize(elapsedHours, 'hour')} ago`;

  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays < 30) return `Synced ${pluralize(elapsedDays, 'day')} ago`;

  const formattedDate = new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `Synced ${formattedDate}`;
};

export const getOfflineSyncDisplayState = ({
  pendingCount = 0,
  deadLetterCount = 0,
  syncError = null,
  lastSuccessAt = null,
  referenceDate = new Date(),
}: {
  pendingCount?: number;
  deadLetterCount?: number;
  syncError?: string | null;
  lastSuccessAt?: string | null;
  referenceDate?: Date;
}): OfflineSyncDisplayState => {
  const lastSyncedLabel = formatRelativeSyncTime(lastSuccessAt, referenceDate);

  if (deadLetterCount > 0) {
    return {
      label: 'Retry failed items',
      tone: 'failed',
      icon: 'alert-circle',
      primaryActionLabel: 'Retry failed items',
      lastSyncedLabel,
      statusMessage: `${pluralize(deadLetterCount, 'failed item')} need attention.`,
    };
  }

  if (syncError) {
    return {
      label: 'Retry failed items',
      tone: 'failed',
      icon: 'alert-circle',
      primaryActionLabel: 'Retry sync',
      lastSyncedLabel,
      statusMessage: 'Sync failed. Your offline changes are still saved locally.',
    };
  }

  if (pendingCount > 0) {
    return {
      label: `${pluralize(pendingCount, 'change')} pending`,
      tone: 'pending',
      icon: 'cloud-upload',
      primaryActionLabel: 'Sync now',
      lastSyncedLabel,
      statusMessage: `${pluralize(pendingCount, 'change')} waiting to upload.`,
    };
  }

  if (lastSuccessAt) {
    return {
      label: lastSyncedLabel,
      tone: 'synced',
      icon: 'checkmark-circle',
      primaryActionLabel: 'Sync now',
      lastSyncedLabel,
      statusMessage: 'All course changes are synced.',
    };
  }

  return {
    label: 'Ready to sync',
    tone: 'idle',
    icon: 'sync-circle',
    primaryActionLabel: 'Sync now',
    lastSyncedLabel,
    statusMessage: 'Offline changes will appear here when they are waiting to upload.',
  };
};

export const parseCourseDate = (value?: string): number | undefined => {
  if (!value) return undefined;

  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : undefined;
};

export const formatDashboardDate = (value?: string) => {
  const timestamp = parseCourseDate(value);
  if (timestamp === undefined) return value || 'No date';

  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const getRecentCourses = <T extends DashboardCourse>(
  courses: T[] = [],
  limit = 5,
): T[] =>
  courses
    .map((course, index) => ({
      course,
      index,
      timestamp: parseCourseDate(course.date) ?? Number.NEGATIVE_INFINITY,
    }))
    .sort((a, b) => {
      if (b.timestamp !== a.timestamp) return b.timestamp - a.timestamp;
      return a.index - b.index;
    })
    .slice(0, limit)
    .map(item => item.course);

export const getUpcomingCourses = <T extends DashboardCourse>(
  courses: T[] = [],
  referenceDate = new Date(),
  limit = 4,
): T[] => {
  const todayStart = new Date(referenceDate);
  todayStart.setHours(0, 0, 0, 0);

  return courses
    .map((course, index) => ({
      course,
      index,
      timestamp: parseCourseDate(course.date),
    }))
    .filter(item => item.timestamp !== undefined && item.timestamp >= todayStart.getTime())
    .sort((a, b) => {
      if ((a.timestamp || 0) !== (b.timestamp || 0)) {
        return (a.timestamp || 0) - (b.timestamp || 0);
      }
      return a.index - b.index;
    })
    .slice(0, limit)
    .map(item => item.course);
};

export const getFavoriteVenues = <T extends DashboardCourse>(
  courses: T[] = [],
  limit = 4,
): FavoriteVenue[] => {
  const venueMap = new Map<string, FavoriteVenue>();

  courses.forEach(course => {
    const venue = course.venue?.trim();
    if (!venue) return;

    const key = venue.toLowerCase();
    const timestamp = parseCourseDate(course.date) ?? Number.NEGATIVE_INFINITY;
    const existing = venueMap.get(key);

    if (!existing) {
      venueMap.set(key, {
        name: venue,
        count: 1,
        lastCourseDate: timestamp,
      });
      return;
    }

    existing.count += 1;
    if (timestamp > (existing.lastCourseDate ?? Number.NEGATIVE_INFINITY)) {
      existing.lastCourseDate = timestamp;
      existing.name = venue;
    }
  });

  return Array.from(venueMap.values())
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      if ((b.lastCourseDate || 0) !== (a.lastCourseDate || 0)) {
        return (b.lastCourseDate || 0) - (a.lastCourseDate || 0);
      }
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);
};

export const getCourseMediaType = (courseImage?: string): CourseMediaType => {
  if (!courseImage) return 'No media';
  if (VIDEO_EXTENSION_PATTERN.test(courseImage)) return 'Video';
  if (IMAGE_EXTENSION_PATTERN.test(courseImage) || /^[a-z][a-z0-9+.-]*:/i.test(courseImage)) {
    return 'Image';
  }
  return 'No media';
};

export const hasPendingCourseComments = (course?: DashboardCourse) =>
  hasPendingCoachComments((course?.reviewComments || []) as CoachCollaborationComment[]);

export const getCourseSyncStatus = (
  course?: DashboardCourse,
  pendingCourseIds: string[] = [],
  failedCourseIds: string[] = [],
): CourseCardSyncStatus => {
  const courseId = course?._id?.toString();

  if (courseId && failedCourseIds.includes(courseId)) return 'failed';
  if (
    (courseId && pendingCourseIds.includes(courseId)) ||
    courseId?.startsWith('local_') ||
    hasPendingCourseComments(course)
  ) {
    return 'pending';
  }

  return 'synced';
};

export const getCoursePdfStatus = (course?: DashboardCourse): CoursePdfStatus => {
  if (course?.shared || course?.sharedAt) return 'Shared';
  return 'PDF ready';
};

export const getDashboardTotals = (courses: DashboardCourse[] = []) => ({
  totalCourses: courses.length,
  totalObstacles: courses.reduce(
    (sum, course) => sum + (Array.isArray(course.obstacles) ? course.obstacles.length : 0),
    0,
  ),
});
