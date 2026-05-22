import { configureStore } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';

import courseReducer, {
  addCourseReviewComment,
  addCourseReviewReply,
  createCourse,
  deleteCourse,
  getCoursesByUser,
  requeueDeadLetterCourseOperations,
  syncPendingCourseOperations,
  toggleCourseReviewResolved,
  updateCourse,
} from '../app/redux/features/courseSlice';
import { __wmTestHooks } from '../app/services/WatermelonCourseSyncService';
import { NOTIFICATION_EVENTS_KEY } from '../app/utils/notifications';

jest.mock('axios');
jest.mock('../app/utils', () => ({
  BaseUrl: 'https://example.com/api/',
  getToken: jest.fn().mockResolvedValue('test-token'),
}));
jest.mock('../app/services/WatermelonCourseSyncService', () => {
  let courses: any[] = [];
  let queueItems: any[] = [];
  let deadLetter: any[] = [];

  return {
    WatermelonCourseSyncService: {
      getCoursesSnapshot: jest.fn(async () => courses),
      replaceCoursesSnapshot: jest.fn(async (next: any[]) => {
        courses = [...next];
      }),
      getQueueSnapshot: jest.fn(async () => ({ items: queueItems, deadLetter })),
      replaceQueueSnapshot: jest.fn(async (items: any[], dead: any[] = []) => {
        queueItems = [...items];
        deadLetter = [...dead];
      }),
    },
    __wmTestHooks: {
      clear: () => {
        courses = [];
        queueItems = [];
        deadLetter = [];
      },
      getCourses: () => courses,
      setCourses: (next: any[]) => {
        courses = [...next];
      },
      getQueueItems: () => queueItems,
      setQueueItems: (next: any[]) => {
        queueItems = [...next];
      },
      setQueueState: (items: any[], dead: any[] = []) => {
        queueItems = [...items];
        deadLetter = [...dead];
      },
    },
  };
});

const mockedAxios = axios as jest.Mocked<typeof axios>;

const getQueueItems = async () => {
  return __wmTestHooks.getQueueItems();
};

const makeFormDataLike = (overrides?: Partial<Record<string, any>>) => {
  const base = {
    courseDesigner: 'Coach A',
    userId: 'user-1',
    date: 'Mon Jan 01 2026',
    name: 'Course One',
    timeAllowed: '60s',
    venue: 'Arena A',
    obstacles: JSON.stringify([
      { fenceType: 'Vertical', line: 'Straight', riderNotes: 'note', strides: '2' },
    ]),
    courseImage: {
      uri: 'file://course.png',
      name: 'course.png',
      type: 'image/png',
    },
    ...overrides,
  };

  return {
    _parts: Object.entries(base),
  } as unknown as FormData;
};

describe('courseSlice offline queue + sync', () => {
  const createTestStore = () =>
    configureStore({
      reducer: {
        course: courseReducer,
      },
    });

  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    __wmTestHooks.clear();
    (NetInfo.fetch as jest.Mock).mockResolvedValue({ isConnected: true });
  });

  it('queues create operation and stores local course when offline', async () => {
    const store = createTestStore();
    mockedAxios.post.mockRejectedValueOnce({ message: 'Network Error', code: 'ERR_NETWORK' });

    const formData = makeFormDataLike();
    const result = await store.dispatch(createCourse(formData));

    expect(createCourse.fulfilled.match(result)).toBe(true);

    const state = store.getState().course;
    expect(state.courses).toHaveLength(1);
    expect(state.courses[0]._id.startsWith('local_')).toBe(true);

    const queue = await getQueueItems();
    expect(queue).toHaveLength(1);
    expect(queue[0].operation).toBe('create');

    const notificationEvents = JSON.parse((await AsyncStorage.getItem(NOTIFICATION_EVENTS_KEY)) || '[]');
    expect(notificationEvents[0]).toMatchObject({
      kind: 'course-added',
      title: 'Course added',
      courseName: 'Course One',
    });
  });

  it('preserves submitted course map metadata when create response omits it', async () => {
    const store = createTestStore();
    const formData = makeFormDataLike({
      obstacles: JSON.stringify([
        {
          id: 'map-1',
          fenceType: 'Vertical',
          line: 'Straight',
          riderNotes: 'note',
          strides: '2',
          number: 1,
          x: 31,
          y: 44,
          rotation: 15,
          color: '#F7B84B',
        },
      ]),
    });

    mockedAxios.post.mockResolvedValueOnce({
      data: {
        _id: 'course-online-1',
        name: 'Course One',
        courseDesigner: 'Coach A',
        date: 'Mon Jan 01 2026',
        venue: 'Arena A',
        timeAllowed: '60s',
        obstacles: [
          { fenceType: 'Vertical', line: 'Straight', riderNotes: 'note', strides: '2' },
        ],
        courseImage: 'https://example.com/course.png',
      },
    });

    const result = await store.dispatch(createCourse(formData));
    expect(createCourse.fulfilled.match(result)).toBe(true);

    const course = store.getState().course.courses[0];
    expect(course.obstacles[0]).toMatchObject({
      id: 'map-1',
      x: 31,
      y: 44,
      rotation: 15,
    });
    expect(__wmTestHooks.getCourses()[0].obstacles[0].x).toBe(31);
  });

  it('keeps cached course map metadata when refreshed server courses omit it', async () => {
    const store = createTestStore();
    __wmTestHooks.setCourses([
      {
        _id: 'course-online-2',
        name: 'Cached Course',
        courseDesigner: 'Coach A',
        date: 'Mon Jan 01 2026',
        venue: 'Arena A',
        timeAllowed: '60s',
        obstacles: [
          {
            id: 'map-cached',
            fenceType: 'Oxer',
            line: 'Bend',
            riderNotes: 'cached',
            strides: '4',
            x: 64,
            y: 28,
            color: '#61A5C2',
          },
        ],
        courseImage: '',
      },
    ]);

    mockedAxios.get.mockResolvedValueOnce({
      data: [
        {
          _id: 'course-online-2',
          name: 'Cached Course',
          courseDesigner: 'Coach A',
          date: 'Mon Jan 01 2026',
          venue: 'Arena A',
          timeAllowed: '60s',
          obstacles: [
            { fenceType: 'Oxer', line: 'Bend', riderNotes: 'cached', strides: '4' },
          ],
          courseImage: '',
        },
      ],
    });

    const result = await store.dispatch(getCoursesByUser());
    expect(getCoursesByUser.fulfilled.match(result)).toBe(true);
    expect(store.getState().course.courses[0].obstacles[0]).toMatchObject({
      id: 'map-cached',
      x: 64,
      y: 28,
      color: '#61A5C2',
    });
  });

  it('queues update operation and updates local cache when offline', async () => {
    const store = createTestStore();

    __wmTestHooks.setCourses([
        {
          _id: 'course-1',
          name: 'Old Name',
          courseDesigner: 'Coach A',
          date: 'Old Date',
          venue: 'Old Venue',
          obstacles: [],
          courseImage: '',
          timeAllowed: '30s',
          reviewComments: [
            {
              id: 'comment-keep-1',
              text: 'Keep this collaboration note.',
              author: 'Coach Umair',
              createdAt: '2026-01-01T10:00:00.000Z',
              category: 'Pace',
              replies: [
                {
                  id: 'reply-keep-1',
                  text: 'Reply survives update.',
                  author: 'Rider One',
                  createdAt: '2026-01-01T10:05:00.000Z',
                },
              ],
            },
          ],
        },
      ]);

    mockedAxios.put.mockRejectedValueOnce({ message: 'Network Error', code: 'ERR_NETWORK' });

    const navigation = { navigate: jest.fn() };
    const setLoader = jest.fn();
    const formData = makeFormDataLike({ name: 'Updated Name', venue: 'Updated Venue' });

    const result = await store.dispatch(
      updateCourse({
        courseId: 'course-1',
        courseData: formData,
        navigation,
        setLoader,
      }),
    );

    expect(updateCourse.fulfilled.match(result)).toBe(true);
    expect(navigation.navigate).toHaveBeenCalledWith('Courses');

    const queue = await getQueueItems();
    expect(queue).toHaveLength(1);
    expect(queue[0].operation).toBe('update');

    const cache = __wmTestHooks.getCourses();
    expect(cache[0].name).toBe('Updated Name');
    expect(cache[0].venue).toBe('Updated Venue');
    expect(cache[0].reviewComments[0]).toMatchObject({
      id: 'comment-keep-1',
      category: 'Pace',
    });
    expect(cache[0].reviewComments[0].replies[0].id).toBe('reply-keep-1');

    const notificationEvents = JSON.parse((await AsyncStorage.getItem(NOTIFICATION_EVENTS_KEY)) || '[]');
    expect(notificationEvents[0]).toMatchObject({
      kind: 'course-updated',
      title: 'Course updated',
      courseName: 'Updated Name',
    });
  });

  it('replays queued operations on sync and drains queue', async () => {
    const store = createTestStore();

    __wmTestHooks.setQueueItems([
        {
          operationId: 'op-1',
          operation: 'create',
          entityId: 'local_1',
          payload: {
            name: 'Queued Course',
            courseDesigner: 'Coach A',
            date: 'Mon Jan 01 2026',
            venue: 'Arena A',
            timeAllowed: '60s',
            obstacles: [],
            userId: 'user-1',
            courseImage: null,
          },
          createdAt: new Date().toISOString(),
          retryCount: 0,
        },
        {
          operationId: 'op-2',
          operation: 'delete',
          entityId: 'course-delete-1',
          createdAt: new Date().toISOString(),
          retryCount: 0,
        },
      ]);

    mockedAxios.post.mockResolvedValueOnce({ data: { ok: true } });
    mockedAxios.delete.mockResolvedValueOnce({ data: { ok: true } });

    const result = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(result)).toBe(true);

    const state = store.getState().course;
    expect(state.syncPendingCount).toBe(0);
    expect(state.syncLastSuccessAt).not.toBeNull();
    expect(state.syncError).toBeNull();

    const queue = await getQueueItems();
    expect(queue).toHaveLength(0);

    const notificationEvents = JSON.parse((await AsyncStorage.getItem(NOTIFICATION_EVENTS_KEY)) || '[]');
    expect(notificationEvents[0]).toMatchObject({
      kind: 'sync-success',
      message: '2 changes have synced successfully.',
    });
  });

  it('keeps per-course pending sync ids when offline queue cannot replay yet', async () => {
    const store = createTestStore();

    __wmTestHooks.setQueueState(
      [
        {
          operationId: 'op-pending-1',
          operation: 'update',
          entityId: 'course-pending-1',
          payload: {
            name: 'Pending Course',
            courseDesigner: 'Coach A',
            date: 'Mon Jan 01 2026',
            venue: 'Arena A',
            timeAllowed: '60s',
            obstacles: [],
            courseImage: null,
          },
          createdAt: new Date().toISOString(),
          retryCount: 0,
        },
      ],
      [
        {
          operationId: 'op-dead-1',
          operation: 'comment',
          entityId: 'course-failed-1',
          payload: {
            commentId: 'comment-1',
            text: 'Needs retry',
            author: 'Coach A',
            createdAt: new Date().toISOString(),
          },
          createdAt: new Date().toISOString(),
          retryCount: 10,
        },
      ],
    );
    (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({ isConnected: false });

    const result = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(result)).toBe(true);

    const state = store.getState().course;
    expect(state.syncPendingCourseIds).toEqual(['course-pending-1']);
    expect(state.syncDeadLetterCourseIds).toEqual(['course-failed-1']);
  });

  it('sets sync error on sync failure and clears it after successful retry', async () => {
    const store = createTestStore();

    (NetInfo.fetch as jest.Mock).mockRejectedValueOnce(new Error('netinfo failed'));
    const failed = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.rejected.match(failed)).toBe(true);
    expect(store.getState().course.syncError).toBeTruthy();

    (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({ isConnected: true });
    const success = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(success)).toBe(true);
    expect(store.getState().course.syncError).toBeNull();
  });

  it('queues delete operation locally when offline', async () => {
    const store = createTestStore();

    __wmTestHooks.setCourses([
        {
          _id: 'course-2',
          name: 'Delete Me',
          courseDesigner: 'Coach A',
          date: 'Mon Jan 01 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
          timeAllowed: '45s',
        },
      ]);

    mockedAxios.delete.mockRejectedValueOnce({ message: 'Network Error', code: 'ERR_NETWORK' });

    const result = await store.dispatch(deleteCourse('course-2'));
    expect(deleteCourse.fulfilled.match(result)).toBe(true);

    const queue = await getQueueItems();
    expect(queue).toHaveLength(1);
    expect(queue[0].operation).toBe('delete');

    const cache = __wmTestHooks.getCourses();
    expect(cache).toHaveLength(0);

    const notificationEvents = JSON.parse((await AsyncStorage.getItem(NOTIFICATION_EVENTS_KEY)) || '[]');
    expect(notificationEvents[0]).toMatchObject({
      kind: 'course-deleted',
      title: 'Course deleted',
      courseName: 'Delete Me',
    });
  });

  it('queues coach comment and marks it synced after replay', async () => {
    const store = createTestStore();

    __wmTestHooks.setCourses([
        {
          _id: 'course-3',
          name: 'Comment Course',
          courseDesigner: 'Coach A',
          date: 'Mon Jan 01 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
          timeAllowed: '50s',
          reviewComments: [],
        },
      ]);

    const addCommentResult = await store.dispatch(
      addCourseReviewComment({
        courseId: 'course-3',
        text: 'Great line selection at fence 3 @Rider.',
        author: 'Coach Umair',
        category: 'Line',
      }),
    );
    expect(addCourseReviewComment.fulfilled.match(addCommentResult)).toBe(true);

    let queue = await getQueueItems();
    expect(queue).toHaveLength(1);
    expect(queue[0].operation).toBe('comment');
    expect(queue[0].payload).toMatchObject({
      category: 'Line',
      mentions: ['Rider'],
      resolved: false,
    });

    mockedAxios.post.mockResolvedValueOnce({
      data: {
        comment: {
          id: 'server-comment-1',
          text: 'Great line selection at fence 3 @Rider.',
          author: 'Coach Umair',
          createdAt: '2026-01-01T10:00:00.000Z',
        },
      },
    });

    const syncResult = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(syncResult)).toBe(true);

    queue = await getQueueItems();
    expect(queue).toHaveLength(0);

    const cache = __wmTestHooks.getCourses();
    expect(cache[0].reviewComments[0].pending).toBe(false);
    expect(cache[0].reviewComments[0].id).toBe('server-comment-1');
    expect(cache[0].reviewComments[0].category).toBe('Line');
    expect(cache[0].reviewComments[0].mentions).toEqual(['Rider']);
  });

  it('uses fallback endpoint when primary comment sync endpoint fails', async () => {
    const store = createTestStore();

    __wmTestHooks.setCourses([
        {
          _id: 'course-4',
          name: 'Fallback Course',
          courseDesigner: 'Coach A',
          date: 'Mon Jan 01 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
          timeAllowed: '55s',
          reviewComments: [],
        },
      ]);

    await store.dispatch(
      addCourseReviewComment({
        courseId: 'course-4',
        text: 'Fallback endpoint test',
        author: 'Coach Fallback',
      }),
    );

    mockedAxios.post
      .mockRejectedValueOnce({ response: { status: 404 } }) // primary endpoint fails
      .mockResolvedValueOnce({
        data: {
          reviewComment: {
            id: 'server-comment-fallback',
            text: 'Fallback endpoint test',
            author: 'Coach Fallback',
            createdAt: '2026-01-01T11:00:00.000Z',
          },
        },
      });

    const syncResult = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(syncResult)).toBe(true);

    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('/courses/course-4/reviews'),
      expect.any(Object),
      expect.any(Object),
    );
    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('/courses/reviews/add'),
      expect.objectContaining({ courseId: 'course-4' }),
      expect.any(Object),
    );

    const cache = __wmTestHooks.getCourses();
    expect(cache[0].reviewComments[0].pending).toBe(false);
    expect(cache[0].reviewComments[0].id).toBe('server-comment-fallback');
  });

  it('queues threaded coach reply and marks it synced after replay', async () => {
    const store = createTestStore();

    __wmTestHooks.setCourses([
      {
        _id: 'course-thread-1',
        name: 'Thread Course',
        courseDesigner: 'Coach A',
        date: 'Mon Jan 01 2026',
        venue: 'Arena A',
        obstacles: [],
        courseImage: '',
        timeAllowed: '55s',
        reviewComments: [
          {
            id: 'comment-1',
            text: 'Watch the approach.',
            author: 'Coach Umair',
            createdAt: '2026-01-01T10:00:00.000Z',
            pending: false,
          },
        ],
      },
    ]);

    const replyResult = await store.dispatch(
      addCourseReviewReply({
        courseId: 'course-thread-1',
        commentId: 'comment-1',
        text: 'Adjusted the line @CoachUmair.',
        author: 'Rider One',
      }),
    );

    expect(addCourseReviewReply.fulfilled.match(replyResult)).toBe(true);

    let queue = await getQueueItems();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({
      operation: 'comment-reply',
      entityId: 'course-thread-1',
    });
    expect(queue[0].payload).toMatchObject({
      parentCommentId: 'comment-1',
      mentions: ['CoachUmair'],
    });
    expect(__wmTestHooks.getCourses()[0].reviewComments[0].replies[0].pending).toBe(true);

    const syncResult = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(syncResult)).toBe(true);

    queue = await getQueueItems();
    expect(queue).toHaveLength(0);
    expect(__wmTestHooks.getCourses()[0].reviewComments[0].replies[0].pending).toBe(false);
  });

  it('queues resolved coach feedback and keeps resolved state after replay', async () => {
    const store = createTestStore();

    __wmTestHooks.setCourses([
      {
        _id: 'course-resolve-1',
        name: 'Resolve Course',
        courseDesigner: 'Coach A',
        date: 'Mon Jan 01 2026',
        venue: 'Arena A',
        obstacles: [],
        courseImage: '',
        timeAllowed: '55s',
        reviewComments: [
          {
            id: 'comment-1',
            text: 'Pace needs tightening.',
            author: 'Coach Umair',
            createdAt: '2026-01-01T10:00:00.000Z',
            pending: false,
          },
        ],
      },
    ]);

    const resolveResult = await store.dispatch(
      toggleCourseReviewResolved({
        courseId: 'course-resolve-1',
        commentId: 'comment-1',
        resolved: true,
        actor: 'Coach Umair',
      }),
    );

    expect(toggleCourseReviewResolved.fulfilled.match(resolveResult)).toBe(true);

    let queue = await getQueueItems();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({
      operation: 'comment-resolve',
      entityId: 'course-resolve-1',
    });
    expect(__wmTestHooks.getCourses()[0].reviewComments[0]).toMatchObject({
      resolved: true,
      resolvedBy: 'Coach Umair',
      pending: true,
    });

    const syncResult = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(syncResult)).toBe(true);

    queue = await getQueueItems();
    expect(queue).toHaveLength(0);
    expect(__wmTestHooks.getCourses()[0].reviewComments[0]).toMatchObject({
      resolved: true,
      resolvedBy: 'Coach Umair',
      pending: false,
    });
  });

  it('preserves local coach collaboration metadata when refreshing simpler server comments', async () => {
    const store = createTestStore();

    __wmTestHooks.setCourses([
      {
        _id: 'course-keep-comments',
        name: 'Metadata Course',
        courseDesigner: 'Coach A',
        date: 'Mon Jan 01 2026',
        venue: 'Arena A',
        obstacles: [],
        courseImage: '',
        timeAllowed: '55s',
        reviewComments: [
          {
            id: 'server-comment-1',
            text: 'Improve the oxer approach.',
            author: 'Coach Umair',
            createdAt: '2026-01-01T10:00:00.000Z',
            category: 'Approach',
            mentions: ['RiderOne'],
            resolved: true,
            resolvedBy: 'Coach Umair',
            resolvedAt: '2026-01-01T11:00:00.000Z',
            replies: [
              {
                id: 'reply-1',
                text: 'Changed the ride @CoachUmair.',
                author: 'Rider One',
                createdAt: '2026-01-01T10:10:00.000Z',
              },
            ],
          },
        ],
      },
    ]);

    mockedAxios.get.mockResolvedValueOnce({
      data: [
        {
          _id: 'course-keep-comments',
          name: 'Metadata Course',
          courseDesigner: 'Coach A',
          date: 'Mon Jan 01 2026',
          venue: 'Arena A',
          obstacles: [],
          courseImage: '',
          timeAllowed: '55s',
          reviewComments: [
            {
              id: 'server-comment-1',
              text: 'Improve the oxer approach.',
              author: 'Coach Umair',
              createdAt: '2026-01-01T10:00:00.000Z',
            },
          ],
        },
      ],
    });

    const refreshResult = await store.dispatch(getCoursesByUser());
    expect(getCoursesByUser.fulfilled.match(refreshResult)).toBe(true);

    expect(__wmTestHooks.getCourses()[0].reviewComments[0]).toMatchObject({
      id: 'server-comment-1',
      category: 'Approach',
      mentions: ['RiderOne'],
      resolved: true,
      resolvedBy: 'Coach Umair',
    });
    expect(__wmTestHooks.getCourses()[0].reviewComments[0].replies[0]).toMatchObject({
      id: 'reply-1',
      mentions: ['CoachUmair'],
    });
  });

  it('moves over-retried operations to dead-letter and requeues them', async () => {
    const store = createTestStore();

    __wmTestHooks.setQueueState(
      [
          {
            operationId: 'op-dead-1',
            operation: 'delete',
            entityId: 'course-dead-1',
            createdAt: new Date().toISOString(),
            retryCount: 9,
          },
        ],
      [],
    );

    mockedAxios.delete.mockRejectedValueOnce({ message: 'Network Error', code: 'ERR_NETWORK' });

    const syncResult = await store.dispatch(syncPendingCourseOperations());
    expect(syncPendingCourseOperations.fulfilled.match(syncResult)).toBe(true);
    expect(store.getState().course.deadLetterCount).toBe(1);

    const requeueResult = await store.dispatch(requeueDeadLetterCourseOperations());
    expect(requeueDeadLetterCourseOperations.fulfilled.match(requeueResult)).toBe(true);
    expect(store.getState().course.deadLetterCount).toBe(0);
    expect(store.getState().course.syncPendingCount).toBeGreaterThan(0);
  });
});
