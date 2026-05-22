import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  normalizeCoachComments,
  type CoachCollaborationComment,
} from './coachCollaboration';

export type NotificationKind =
  | 'coach-comment'
  | 'sync-failed'
  | 'sync-success'
  | 'email-confirmation'
  | 'course-shared'
  | 'course-added'
  | 'course-updated'
  | 'course-deleted'
  | 'media-annotation'
  | 'training-diary'
  | 'account-notice';

export type NotificationTone = 'comment' | 'warning' | 'success' | 'account' | 'activity';

export type NotificationFilter =
  | 'all'
  | 'comments'
  | 'sync'
  | 'account'
  | 'activity'
  | 'course-added'
  | 'course-updated'
  | 'course-deleted'
  | 'media-annotation'
  | 'training-diary';

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  tone: NotificationTone;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  actionLabel?: string;
  courseId?: string;
  courseName?: string;
  email?: string;
};

export type StoredNotificationEvent = Omit<NotificationItem, 'read'>;

export type NotificationCourse = {
  _id?: string;
  name?: string;
  reviewComments?: CoachCollaborationComment[];
  shared?: boolean;
  sharedAt?: string;
};

export const NOTIFICATION_EVENTS_KEY = 'coursewalk:notificationEvents';
export const READ_NOTIFICATIONS_KEY = 'coursewalk:readNotifications';
export const DELETED_NOTIFICATIONS_KEY = 'coursewalk:deletedNotifications';
export const PENDING_EMAIL_CONFIRMATION_KEY = 'coursewalk:pendingEmailConfirmation';

const MAX_STORED_EVENTS = 40;
const MAX_COMMENT_NOTIFICATIONS = 12;
const notificationStateListeners = new Set<() => void>();

export const subscribeToNotificationStateChanges = (listener: () => void) => {
  notificationStateListeners.add(listener);
  return () => {
    notificationStateListeners.delete(listener);
  };
};

const notifyNotificationStateChanged = () => {
  notificationStateListeners.forEach(listener => {
    try {
      listener();
    } catch (error) {
      console.error('Unable to notify notification state listener', error);
    }
  });
};

const toTimestamp = (value?: string | null) => {
  const timestamp = value ? new Date(value).getTime() : NaN;
  return Number.isFinite(timestamp) ? timestamp : 0;
};

const safeJsonParse = <T>(value: string | null, fallback: T): T => {
  if (!value) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const dedupeEvents = (events: StoredNotificationEvent[]) => {
  const seen = new Set<string>();

  return events
    .filter(event => {
      if (!event?.id || seen.has(event.id)) return false;
      seen.add(event.id);
      return true;
    })
    .sort((a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt))
    .slice(0, MAX_STORED_EVENTS);
};

const dedupeNotificationItems = (items: NotificationItem[]) => {
  const seen = new Set<string>();

  return items.filter(item => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

const normalizeEmail = (email?: string | null) => (email || '').trim().toLowerCase();

export const loadNotificationEvents = async (): Promise<StoredNotificationEvent[]> =>
  safeJsonParse<StoredNotificationEvent[]>(
    await AsyncStorage.getItem(NOTIFICATION_EVENTS_KEY),
    [],
  );

export const saveNotificationEvents = async (events: StoredNotificationEvent[]) => {
  await AsyncStorage.setItem(NOTIFICATION_EVENTS_KEY, JSON.stringify(dedupeEvents(events)));
};

export const addNotificationEvent = async (event: StoredNotificationEvent) => {
  try {
    const events = await loadNotificationEvents();
    await saveNotificationEvents([event, ...events.filter(item => item.id !== event.id)]);
    notifyNotificationStateChanged();
  } catch (error) {
    console.error('Unable to store notification event', error);
  }
};

export const loadReadNotificationIds = async (): Promise<string[]> =>
  safeJsonParse<string[]>(await AsyncStorage.getItem(READ_NOTIFICATIONS_KEY), []);

export const markNotificationIdsRead = async (ids: string[]) => {
  const next = Array.from(new Set([...(await loadReadNotificationIds()), ...ids]));
  await AsyncStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(next));
  notifyNotificationStateChanged();
  return next;
};

export const loadDeletedNotificationIds = async (): Promise<string[]> =>
  safeJsonParse<string[]>(await AsyncStorage.getItem(DELETED_NOTIFICATIONS_KEY), []);

export const deleteNotificationIds = async (ids: string[]) => {
  const normalizedIds = ids.filter(Boolean);
  const next = Array.from(new Set([...(await loadDeletedNotificationIds()), ...normalizedIds]));
  await AsyncStorage.setItem(DELETED_NOTIFICATIONS_KEY, JSON.stringify(next));

  const events = await loadNotificationEvents();
  if (events.length) {
    await saveNotificationEvents(events.filter(event => !normalizedIds.includes(event.id)));
  }

  notifyNotificationStateChanged();
  return next;
};

export const setPendingEmailConfirmation = async (email?: string | null) => {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return;

  await AsyncStorage.setItem(
    PENDING_EMAIL_CONFIRMATION_KEY,
    JSON.stringify({
      email: normalizedEmail,
      createdAt: new Date().toISOString(),
    }),
  );
  notifyNotificationStateChanged();
};

export const clearPendingEmailConfirmation = async (email?: string | null) => {
  if (!email) {
    await AsyncStorage.removeItem(PENDING_EMAIL_CONFIRMATION_KEY);
    notifyNotificationStateChanged();
    return;
  }

  const pending = await loadPendingEmailConfirmation();
  if (!pending || normalizeEmail(pending.email) === normalizeEmail(email)) {
    await AsyncStorage.removeItem(PENDING_EMAIL_CONFIRMATION_KEY);
    notifyNotificationStateChanged();
  }
};

export const loadPendingEmailConfirmation = async (): Promise<{
  email: string;
  createdAt: string;
} | null> => {
  const parsed = safeJsonParse<{ email?: string; createdAt?: string } | null>(
    await AsyncStorage.getItem(PENDING_EMAIL_CONFIRMATION_KEY),
    null,
  );
  const email = normalizeEmail(parsed?.email);

  if (!email) return null;

  return {
    email,
    createdAt: parsed?.createdAt || new Date().toISOString(),
  };
};

export const createSyncSuccessNotificationEvent = ({
  syncedCount,
  createdAt = new Date().toISOString(),
}: {
  syncedCount: number;
  createdAt?: string;
}): StoredNotificationEvent => ({
  id: `sync-success:${createdAt}`,
  kind: 'sync-success',
  tone: 'success',
  title: 'Uploads completed',
  message: `${syncedCount} ${syncedCount === 1 ? 'change has' : 'changes have'} synced successfully.`,
  createdAt,
  actionLabel: 'View courses',
});

export const createCourseSharedNotificationEvent = ({
  courseId,
  courseName,
  createdAt = new Date().toISOString(),
}: {
  courseId?: string;
  courseName?: string;
  createdAt?: string;
}): StoredNotificationEvent => {
  const safeName = courseName?.trim() || 'Course';

  return {
    id: `course-shared:${courseId || safeName}:${createdAt}`,
    kind: 'course-shared',
    tone: 'activity',
    title: 'Course shared',
    message: `${safeName} was shared as a PDF.`,
    createdAt,
    actionLabel: 'Open course',
    courseId,
    courseName: safeName,
  };
};

export const createCourseAddedNotificationEvent = ({
  courseId,
  courseName,
  createdAt = new Date().toISOString(),
}: {
  courseId?: string;
  courseName?: string;
  createdAt?: string;
}): StoredNotificationEvent => {
  const safeName = courseName?.trim() || 'Course';

  return {
    id: `course-added:${courseId || safeName}:${createdAt}`,
    kind: 'course-added',
    tone: 'activity',
    title: 'Course added',
    message: `${safeName} was added to your course library.`,
    createdAt,
    actionLabel: 'Open course',
    courseId,
    courseName: safeName,
  };
};

export const createCourseUpdatedNotificationEvent = ({
  courseId,
  courseName,
  createdAt = new Date().toISOString(),
}: {
  courseId?: string;
  courseName?: string;
  createdAt?: string;
}): StoredNotificationEvent => {
  const safeName = courseName?.trim() || 'Course';

  return {
    id: `course-updated:${courseId || safeName}:${createdAt}`,
    kind: 'course-updated',
    tone: 'activity',
    title: 'Course updated',
    message: `${safeName} was edited and saved.`,
    createdAt,
    actionLabel: 'Review changes',
    courseId,
    courseName: safeName,
  };
};

export const createCourseDeletedNotificationEvent = ({
  courseId,
  courseName,
  createdAt = new Date().toISOString(),
}: {
  courseId?: string;
  courseName?: string;
  createdAt?: string;
}): StoredNotificationEvent => {
  const safeName = courseName?.trim() || 'Course';

  return {
    id: `course-deleted:${courseId || safeName}:${createdAt}`,
    kind: 'course-deleted',
    tone: 'activity',
    title: 'Course deleted',
    message: `${safeName} was removed from your course library.`,
    createdAt,
    courseId,
    courseName: safeName,
  };
};

export const createMediaAnnotationNotificationEvent = ({
  courseId,
  courseName,
  annotationCount,
  mediaType = 'image',
  videoTimestampSeconds,
  createdAt = new Date().toISOString(),
}: {
  courseId?: string;
  courseName?: string;
  annotationCount: number;
  mediaType?: 'image' | 'video';
  videoTimestampSeconds?: number;
  createdAt?: string;
}): StoredNotificationEvent => {
  const safeName = courseName?.trim() || 'Course';
  const safeCount = Math.max(0, Math.floor(annotationCount || 0));
  const timestampLabel =
    mediaType === 'video' && Number.isFinite(videoTimestampSeconds)
      ? ` at ${Math.max(0, Number(videoTimestampSeconds)).toFixed(1).replace(/\.0$/, '')}s`
      : '';

  return {
    id: `media-annotation:${courseId || safeName}:${createdAt}`,
    kind: 'media-annotation',
    tone: 'activity',
    title: 'Media annotations saved',
    message: `${safeCount} annotation${safeCount === 1 ? '' : 's'} saved on ${safeName}${timestampLabel}.`,
    createdAt,
    actionLabel: 'Open course',
    courseId,
    courseName: safeName,
  };
};

export const createTrainingDiaryNotificationEvent = ({
  courseId,
  courseName,
  actualTimeSeconds,
  faults,
  refusals,
  isUpdate = false,
  createdAt = new Date().toISOString(),
}: {
  courseId?: string;
  courseName?: string;
  actualTimeSeconds?: number;
  faults?: number;
  refusals?: number;
  isUpdate?: boolean;
  createdAt?: string;
}): StoredNotificationEvent => {
  const safeName = courseName?.trim() || 'Course';
  const timeLabel = Number.isFinite(actualTimeSeconds)
    ? `${Number(actualTimeSeconds).toFixed(1).replace(/\.0$/, '')}s`
    : 'Attempt';
  const faultsLabel = `${Math.max(0, Number(faults || 0))} fault${Number(faults || 0) === 1 ? '' : 's'}`;
  const refusalsLabel = `${Math.max(0, Number(refusals || 0))} refusal${Number(refusals || 0) === 1 ? '' : 's'}`;

  return {
    id: `training-diary:${courseId || safeName}:${createdAt}`,
    kind: 'training-diary',
    tone: 'activity',
    title: isUpdate ? 'Training attempt updated' : 'Training attempt logged',
    message: `${timeLabel}, ${faultsLabel}, ${refusalsLabel} recorded for ${safeName}.`,
    createdAt,
    actionLabel: 'Open diary',
    courseId,
    courseName: safeName,
  };
};

const createCoachCommentNotifications = (
  courses: NotificationCourse[] = [],
  readIds: string[] = [],
): NotificationItem[] => {
  const readSet = new Set(readIds);
  const notifications: NotificationItem[] = [];

  courses.forEach(course => {
    const courseId = course._id || '';
    const courseName = course.name || 'Untitled course';

    normalizeCoachComments(course.reviewComments || []).forEach(comment => {
      if (comment.resolved) return;

      notifications.push({
        id: `coach-comment:${courseId}:${comment.id}`,
        kind: 'coach-comment',
        tone: 'comment',
        title: `${comment.author || 'Coach'} left feedback`,
        message: comment.text || 'New coach feedback is waiting for review.',
        createdAt: comment.createdAt,
        read: readSet.has(`coach-comment:${courseId}:${comment.id}`),
        actionLabel: 'Open course',
        courseId,
        courseName,
      });

      comment.replies.forEach(reply => {
        notifications.push({
          id: `coach-comment:${courseId}:${comment.id}:${reply.id}`,
          kind: 'coach-comment',
          tone: 'comment',
          title: `${reply.author || 'Coach'} replied`,
          message: reply.text || 'New reply in coach feedback.',
          createdAt: reply.createdAt,
          read: readSet.has(`coach-comment:${courseId}:${comment.id}:${reply.id}`),
          actionLabel: 'Open thread',
          courseId,
          courseName,
        });
      });
    });
  });

  return notifications
    .sort((a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt))
    .slice(0, MAX_COMMENT_NOTIFICATIONS);
};

const createSharedCourseNotifications = (
  courses: NotificationCourse[] = [],
  readIds: string[] = [],
): NotificationItem[] => {
  const readSet = new Set(readIds);

  return courses
    .filter(course => Boolean(course.shared || course.sharedAt))
    .map(course => {
      const createdAt = course.sharedAt || new Date().toISOString();
      const id = `course-shared:${course._id || course.name}:${createdAt}`;

      return {
        id,
        kind: 'course-shared' as const,
        tone: 'activity' as const,
        title: 'Course shared',
        message: `${course.name || 'Course'} has shared activity.`,
        createdAt,
        read: readSet.has(id),
        actionLabel: 'Open course',
        courseId: course._id,
        courseName: course.name,
      };
    });
};

export const buildNotifications = ({
  courses = [],
  events = [],
  readIds = [],
  deletedIds = [],
  pendingEmailConfirmation = null,
  deadLetterCount = 0,
  syncError = null,
  accountError = null,
  referenceDate = new Date(),
}: {
  courses?: NotificationCourse[];
  events?: StoredNotificationEvent[];
  readIds?: string[];
  deletedIds?: string[];
  pendingEmailConfirmation?: { email: string; createdAt: string } | null;
  syncPendingCount?: number;
  deadLetterCount?: number;
  syncError?: string | null;
  accountError?: string | null;
  referenceDate?: Date;
}): NotificationItem[] => {
  const readSet = new Set(readIds);
  const notifications: NotificationItem[] = [
    ...createCoachCommentNotifications(courses, readIds),
    ...createSharedCourseNotifications(courses, readIds),
    ...events.map(event => ({
      ...event,
      read: readSet.has(event.id),
    })),
  ];

  if (deadLetterCount > 0) {
    notifications.push({
      id: 'sync-failed:dead-letter',
      kind: 'sync-failed',
      tone: 'warning',
      title: 'Retry failed uploads',
      message: `${deadLetterCount} ${deadLetterCount === 1 ? 'item needs' : 'items need'} attention before syncing.`,
      createdAt: referenceDate.toISOString(),
      read: readSet.has('sync-failed:dead-letter'),
      actionLabel: 'Retry failed items',
    });
  } else if (syncError) {
    notifications.push({
      id: 'sync-failed:error',
      kind: 'sync-failed',
      tone: 'warning',
      title: 'Sync needs attention',
      message: typeof syncError === 'string' ? syncError : 'Sync failed. Your work is still saved locally.',
      createdAt: referenceDate.toISOString(),
      read: readSet.has('sync-failed:error'),
      actionLabel: 'Retry sync',
    });
  }

  if (pendingEmailConfirmation?.email) {
    notifications.push({
      id: `email-confirmation:${pendingEmailConfirmation.email}`,
      kind: 'email-confirmation',
      tone: 'account',
      title: 'Confirm your email',
      message: `Enter the email key sent to ${pendingEmailConfirmation.email}.`,
      createdAt: pendingEmailConfirmation.createdAt,
      read: readSet.has(`email-confirmation:${pendingEmailConfirmation.email}`),
      actionLabel: 'Confirm email',
      email: pendingEmailConfirmation.email,
    });
  }

  if (accountError) {
    notifications.push({
      id: 'account-notice:error',
      kind: 'account-notice',
      tone: 'account',
      title: 'Account notice',
      message: accountError,
      createdAt: referenceDate.toISOString(),
      read: readSet.has('account-notice:error'),
    });
  }

  const deletedSet = new Set(deletedIds);

  return dedupeNotificationItems(notifications).filter(item => !deletedSet.has(item.id)).sort((a, b) => {
    const attentionScore = (item: NotificationItem) =>
      item.kind === 'sync-failed' || item.kind === 'email-confirmation' || item.kind === 'account-notice'
        ? 1
        : 0;
    if (attentionScore(b) !== attentionScore(a)) return attentionScore(b) - attentionScore(a);
    if (Number(a.read) !== Number(b.read)) return Number(a.read) - Number(b.read);
    return toTimestamp(b.createdAt) - toTimestamp(a.createdAt);
  });
};

export const getNotificationUnreadCount = (items: NotificationItem[] = []) =>
  items.filter(item => !item.read).length;

export const filterNotifications = (
  items: NotificationItem[] = [],
  filter: NotificationFilter = 'all',
) => {
  if (filter === 'all') return items;
  if (filter === 'comments') return items.filter(item => item.kind === 'coach-comment');
  if (filter === 'sync') return items.filter(item => item.kind === 'sync-failed' || item.kind === 'sync-success');
  if (filter === 'account') {
    return items.filter(item => item.kind === 'email-confirmation' || item.kind === 'account-notice');
  }
  if (filter === 'course-added') return items.filter(item => item.kind === 'course-added');
  if (filter === 'course-updated') return items.filter(item => item.kind === 'course-updated');
  if (filter === 'course-deleted') return items.filter(item => item.kind === 'course-deleted');
  if (filter === 'media-annotation') return items.filter(item => item.kind === 'media-annotation');
  if (filter === 'training-diary') return items.filter(item => item.kind === 'training-diary');
  return items.filter(item =>
    item.kind === 'course-shared' ||
    item.kind === 'course-added' ||
    item.kind === 'course-updated' ||
    item.kind === 'course-deleted' ||
    item.kind === 'media-annotation' ||
    item.kind === 'training-diary',
  );
};

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const groupNotifications = (
  items: NotificationItem[] = [],
  referenceDate = new Date(),
) => {
  const groups = [
    { title: 'Needs attention', data: [] as NotificationItem[] },
    { title: 'Today', data: [] as NotificationItem[] },
    { title: 'Earlier', data: [] as NotificationItem[] },
  ];

  items.forEach(item => {
    if (item.kind === 'sync-failed' || item.kind === 'email-confirmation' || item.kind === 'account-notice') {
      groups[0].data.push(item);
      return;
    }

    const date = new Date(item.createdAt);
    if (Number.isFinite(date.getTime()) && isSameDay(date, referenceDate)) {
      groups[1].data.push(item);
      return;
    }

    groups[2].data.push(item);
  });

  return groups.filter(group => group.data.length > 0);
};

export const formatNotificationTime = (value?: string) => {
  const timestamp = toTimestamp(value);
  if (!timestamp) return 'Just now';

  const date = new Date(timestamp);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
};
