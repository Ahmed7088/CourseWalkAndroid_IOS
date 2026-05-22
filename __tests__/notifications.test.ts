import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  buildNotifications,
  clearPendingEmailConfirmation,
  createCourseAddedNotificationEvent,
  createCourseDeletedNotificationEvent,
  createCourseSharedNotificationEvent,
  createCourseUpdatedNotificationEvent,
  createMediaAnnotationNotificationEvent,
  createSyncSuccessNotificationEvent,
  createTrainingDiaryNotificationEvent,
  deleteNotificationIds,
  filterNotifications,
  getNotificationUnreadCount,
  groupNotifications,
  loadPendingEmailConfirmation,
  markNotificationIdsRead,
  setPendingEmailConfirmation,
  subscribeToNotificationStateChanges,
} from '../app/utils/notifications';

describe('notification helpers', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('derives unresolved coach comments and replies from course data', () => {
    const notifications = buildNotifications({
      courses: [
        {
          _id: 'course-1',
          name: 'Arena Lines',
          reviewComments: [
            {
              id: 'comment-1',
              text: 'Shorten the line to fence 4.',
              author: 'Coach Umair',
              createdAt: '2026-05-20T10:00:00.000Z',
              replies: [
                {
                  id: 'reply-1',
                  text: 'Adjusted it.',
                  author: 'Rider One',
                  createdAt: '2026-05-20T10:05:00.000Z',
                },
              ],
            },
            {
              id: 'comment-2',
              text: 'Resolved note.',
              author: 'Coach Umair',
              createdAt: '2026-05-20T11:00:00.000Z',
              resolved: true,
            },
          ],
        },
      ],
      referenceDate: new Date('2026-05-20T12:00:00.000Z'),
    });

    expect(notifications.map(item => item.id)).toEqual([
      'coach-comment:course-1:comment-1:reply-1',
      'coach-comment:course-1:comment-1',
    ]);
  });

  it('builds sync failure and success notifications', () => {
    const successEvent = createSyncSuccessNotificationEvent({
      syncedCount: 2,
      createdAt: '2026-05-20T10:00:00.000Z',
    });
    const notifications = buildNotifications({
      events: [successEvent],
      deadLetterCount: 3,
      referenceDate: new Date('2026-05-20T12:00:00.000Z'),
    });

    expect(notifications[0]).toMatchObject({
      id: 'sync-failed:dead-letter',
      kind: 'sync-failed',
      actionLabel: 'Retry failed items',
    });
    expect(notifications.find(item => item.kind === 'sync-success')).toMatchObject({
      message: '2 changes have synced successfully.',
    });
  });

  it('applies local read state without deleting source events', async () => {
    const event = createCourseSharedNotificationEvent({
      courseId: 'course-1',
      courseName: 'Shared Course',
      createdAt: '2026-05-20T10:00:00.000Z',
    });

    const readIds = await markNotificationIdsRead([event.id]);
    const notifications = buildNotifications({
      events: [event],
      readIds,
    });

    expect(notifications[0]).toMatchObject({ id: event.id, read: true });
    expect(getNotificationUnreadCount(notifications)).toBe(0);
  });

  it('notifies subscribers when notification read state changes', async () => {
    const listener = jest.fn();
    const unsubscribe = subscribeToNotificationStateChanges(listener);

    await markNotificationIdsRead(['notification-1']);
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('sorts attention notifications first and groups feed sections', () => {
    const notifications = buildNotifications({
      events: [
        createCourseSharedNotificationEvent({
          courseId: 'course-1',
          courseName: 'Shared Course',
          createdAt: '2026-05-20T11:00:00.000Z',
        }),
      ],
      pendingEmailConfirmation: {
        email: 'rider@example.com',
        createdAt: '2026-05-19T08:00:00.000Z',
      },
      referenceDate: new Date('2026-05-20T12:00:00.000Z'),
    });

    expect(notifications[0].kind).toBe('email-confirmation');
    expect(groupNotifications(notifications, new Date('2026-05-20T12:00:00.000Z')).map(group => group.title))
      .toEqual(['Needs attention', 'Today']);
  });

  it('filters notification categories and handles missing dates safely', () => {
    const notifications = buildNotifications({
      events: [
        {
          id: 'event-1',
          kind: 'course-shared',
          tone: 'activity',
          title: 'Course shared',
          message: 'Shared',
          createdAt: 'not-a-date',
        },
      ],
      syncError: 'Sync failed',
    });

    expect(filterNotifications(notifications, 'sync')).toHaveLength(1);
    expect(filterNotifications(notifications, 'activity')).toHaveLength(1);
  });

  it('builds and filters course add, update, and delete notifications', () => {
    const addedEvent = createCourseAddedNotificationEvent({
      courseId: 'course-1',
      courseName: 'Fresh Track',
      createdAt: '2026-05-20T10:00:00.000Z',
    });
    const updatedEvent = createCourseUpdatedNotificationEvent({
      courseId: 'course-1',
      courseName: 'Fresh Track',
      createdAt: '2026-05-20T11:00:00.000Z',
    });
    const deletedEvent = createCourseDeletedNotificationEvent({
      courseId: 'course-1',
      courseName: 'Fresh Track',
      createdAt: '2026-05-20T12:00:00.000Z',
    });
    const notifications = buildNotifications({
      events: [addedEvent, updatedEvent, deletedEvent],
    });

    expect(notifications.map(item => item.kind)).toEqual(['course-deleted', 'course-updated', 'course-added']);
    expect(filterNotifications(notifications, 'course-added')).toMatchObject([
      { title: 'Course added', courseName: 'Fresh Track' },
    ]);
    expect(filterNotifications(notifications, 'course-updated')).toMatchObject([
      { title: 'Course updated', actionLabel: 'Review changes' },
    ]);
    expect(filterNotifications(notifications, 'course-deleted')).toMatchObject([
      { title: 'Course deleted', message: 'Fresh Track was removed from your course library.' },
    ]);
    expect(filterNotifications(notifications, 'activity')).toHaveLength(3);
  });

  it('hides deleted notification ids without deleting source data', async () => {
    const event = createCourseDeletedNotificationEvent({
      courseId: 'course-1',
      courseName: 'Fresh Track',
      createdAt: '2026-05-20T12:00:00.000Z',
    });

    const deletedIds = await deleteNotificationIds([event.id]);
    const notifications = buildNotifications({
      events: [event],
      deletedIds,
    });

    expect(notifications).toHaveLength(0);
  });

  it('builds and filters annotation and training diary notifications as activity', () => {
    const annotationEvent = createMediaAnnotationNotificationEvent({
      courseId: 'course-1',
      courseName: 'Annotation Course',
      annotationCount: 3,
      createdAt: '2026-05-20T10:00:00.000Z',
    });
    const diaryEvent = createTrainingDiaryNotificationEvent({
      courseId: 'course-1',
      courseName: 'Annotation Course',
      actualTimeSeconds: 72.4,
      faults: 4,
      refusals: 1,
      createdAt: '2026-05-20T11:00:00.000Z',
    });
    const notifications = buildNotifications({
      events: [annotationEvent, diaryEvent],
    });

    expect(filterNotifications(notifications, 'media-annotation')).toMatchObject([
      { title: 'Media annotations saved', message: '3 annotations saved on Annotation Course.' },
    ]);
    expect(filterNotifications(notifications, 'training-diary')).toMatchObject([
      {
        title: 'Training attempt logged',
        message: '72.4s, 4 faults, 1 refusal recorded for Annotation Course.',
      },
    ]);
    expect(filterNotifications(notifications, 'activity')).toHaveLength(2);
  });

  it('stores and clears pending email confirmation reminders', async () => {
    await setPendingEmailConfirmation('Rider@Example.com ');
    expect(await loadPendingEmailConfirmation()).toMatchObject({
      email: 'rider@example.com',
    });

    await clearPendingEmailConfirmation('rider@example.com');
    expect(await loadPendingEmailConfirmation()).toBeNull();
  });
});
