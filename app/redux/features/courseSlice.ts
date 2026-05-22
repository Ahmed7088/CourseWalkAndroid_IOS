import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import NetInfo from '@react-native-community/netinfo';
import { RootState } from '../store';
import { BaseUrl, getToken } from '../../utils';
import {
  DEFAULT_COACH_COMMENT_CATEGORY,
  extractCoachMentions,
  mergeCoachCommentsWithLocalMetadata,
  mergeCoachCommentWithServer,
  normalizeCoachComments,
  type CoachCollaborationComment,
  type CoachCommentCategory,
  type CoachCommentReply,
} from '../../utils/coachCollaboration';
import {
  addNotificationEvent,
  createCourseAddedNotificationEvent,
  createCourseDeletedNotificationEvent,
  createCourseUpdatedNotificationEvent,
  createSyncSuccessNotificationEvent,
} from '../../utils/notifications';

interface CourseObstacle {
  id?: string;
  fenceType: string;
  line: string;
  riderNotes: string;
  strides: string;
  number?: number;
  x?: number;
  y?: number;
  rotation?: number;
  scale?: number;
  color?: string;
  connectedToNext?: boolean;
  mapNote?: string;
}

export interface CourseReviewReply extends CoachCommentReply {}
export interface CourseReviewComment extends CoachCollaborationComment {}

interface Course {
  _id: string;
  name: string;
  courseDesigner: string;
  date: string;
  venue: string;
  obstacles: CourseObstacle[];
  courseImage: string;
  timeAllowed: string;
  reviewComments?: CourseReviewComment[];
}

type QueueOperationType = 'create' | 'update' | 'delete' | 'comment' | 'comment-reply' | 'comment-resolve';

interface CourseQueueCoursePayload {
  name: string;
  courseDesigner: string;
  date: string;
  venue: string;
  timeAllowed: string;
  obstacles: CourseObstacle[];
  userId?: string;
  courseImage?: {
    uri: string;
    name: string;
    type: string;
  } | null;
}

interface CourseQueueCommentPayload {
  commentId: string;
  text: string;
  author: string;
  createdAt: string;
  category?: CoachCommentCategory;
  mentions?: string[];
  resolved?: boolean;
  replies?: CourseReviewReply[];
}

interface CourseQueueReplyPayload {
  parentCommentId: string;
  replyId: string;
  text: string;
  author: string;
  createdAt: string;
  mentions?: string[];
}

interface CourseQueueResolvePayload {
  commentId: string;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
}

type CourseQueuePayload =
  | CourseQueueCoursePayload
  | CourseQueueCommentPayload
  | CourseQueueReplyPayload
  | CourseQueueResolvePayload;

interface CourseQueueOperation {
  operationId: string;
  operation: QueueOperationType;
  entityId: string;
  payload?: CourseQueuePayload;
  createdAt: string;
  retryCount: number;
}

interface CourseState {
  courses: Course[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  syncPendingCount: number;
  deadLetterCount: number;
  syncPendingCourseIds: string[];
  syncDeadLetterCourseIds: string[];
  syncLastSuccessAt: string | null;
  syncError: string | null;
}

const API_URL = BaseUrl + 'courses';
const QUEUE_SCHEMA_VERSION = 1;
const MAX_QUEUE_RETRIES = 10;
let isCourseSyncInProgress = false;
let watermelonServiceCache: any = undefined;

interface QueueStorageState {
  version: number;
  items: CourseQueueOperation[];
  deadLetter: CourseQueueOperation[];
}

const getQueueCourseIds = (items: CourseQueueOperation[] = []) =>
  Array.from(new Set(items.map(item => item.entityId).filter(Boolean)));

const getWatermelonService = () => {
  if (watermelonServiceCache !== undefined) {
    return watermelonServiceCache;
  }

  try {
    // Lazy import so app boot does not eagerly initialize db before needed.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const module = require('../../services/WatermelonCourseSyncService');
    watermelonServiceCache = module.WatermelonCourseSyncService ?? null;
    if (module.assertWatermelonDbHealth) {
      module.assertWatermelonDbHealth().catch((error: unknown) => {
        console.error('WatermelonDB health check failed', error);
      });
    }
    return watermelonServiceCache;
  } catch {
    watermelonServiceCache = null;
    return watermelonServiceCache;
  }
};

const createTempId = () => `local_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const parseFormDataParts = (formData: FormData) => {
  const parts = ((formData as any)?._parts ?? []) as [string, any][];
  const map: Record<string, any> = {};

  parts.forEach(([key, value]) => {
    map[key] = value;
  });

  return map;
};

const mapFormDataToLocalCourse = (formData: FormData, localId: string): Course => {
  const map = parseFormDataParts(formData);
  let parsedObstacles: CourseObstacle[] = [];

  try {
    parsedObstacles = map.obstacles ? JSON.parse(map.obstacles) : [];
  } catch {
    parsedObstacles = [];
  }

  return {
    _id: localId,
    name: map.name || 'Untitled Course',
    courseDesigner: map.courseDesigner || '',
    date: map.date || new Date().toDateString(),
    venue: map.venue || '',
    obstacles: parsedObstacles,
    courseImage: map.courseImage?.uri || '',
    timeAllowed: map.timeAllowed || '',
  };
};

const mapFormDataToQueuePayload = (formData: FormData) => {
  const map = parseFormDataParts(formData);
  let parsedObstacles: CourseObstacle[] = [];

  try {
    parsedObstacles = map.obstacles ? JSON.parse(map.obstacles) : [];
  } catch {
    parsedObstacles = [];
  }

  const image = map.courseImage
    ? {
        uri: map.courseImage.uri,
        name: map.courseImage.name,
        type: map.courseImage.type,
      }
    : null;

  return {
    name: map.name || 'Untitled Course',
    courseDesigner: map.courseDesigner || '',
    date: map.date || new Date().toDateString(),
    venue: map.venue || '',
    timeAllowed: map.timeAllowed || '',
    obstacles: parsedObstacles,
    userId: map.userId || undefined,
    courseImage: image,
  };
};

const areCoursePayloadsEqual = (
  a: CourseQueueCoursePayload | undefined,
  b: CourseQueueCoursePayload,
) => {
  if (!a) return false;
  return (
    a.name === b.name &&
    a.courseDesigner === b.courseDesigner &&
    a.date === b.date &&
    a.venue === b.venue &&
    a.timeAllowed === b.timeAllowed &&
    a.userId === b.userId &&
    JSON.stringify(a.obstacles || []) === JSON.stringify(b.obstacles || []) &&
    (a.courseImage?.uri || '') === (b.courseImage?.uri || '')
  );
};

const toFiniteNumber = (value: unknown) => {
  const next = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(next) ? next : undefined;
};

const hasCourseMapCoordinates = (obstacles: CourseObstacle[] = []) =>
  obstacles.some(
    obstacle =>
      toFiniteNumber(obstacle?.x) !== undefined &&
      toFiniteNumber(obstacle?.y) !== undefined,
  );

const mergeObstacleMapMetadata = (
  serverObstacle: CourseObstacle,
  layoutObstacle?: CourseObstacle,
): CourseObstacle => {
  if (!layoutObstacle) {
    return serverObstacle;
  }

  return {
    ...layoutObstacle,
    ...serverObstacle,
    id: serverObstacle.id ?? layoutObstacle.id,
    number: serverObstacle.number ?? layoutObstacle.number,
    x: serverObstacle.x ?? layoutObstacle.x,
    y: serverObstacle.y ?? layoutObstacle.y,
    rotation: serverObstacle.rotation ?? layoutObstacle.rotation,
    scale: serverObstacle.scale ?? layoutObstacle.scale,
    color: serverObstacle.color ?? layoutObstacle.color,
    connectedToNext: serverObstacle.connectedToNext ?? layoutObstacle.connectedToNext,
    mapNote: serverObstacle.mapNote ?? layoutObstacle.mapNote,
  };
};

const mergeCourseMapLayout = (course: Course, layoutCourse?: Course): Course => {
  if (
    !layoutCourse ||
    hasCourseMapCoordinates(course.obstacles || []) ||
    !hasCourseMapCoordinates(layoutCourse.obstacles || []) ||
    (course.obstacles || []).length !== (layoutCourse.obstacles || []).length
  ) {
    return course;
  }

  return {
    ...course,
    obstacles: (course.obstacles || []).map((obstacle, index) =>
      mergeObstacleMapMetadata(obstacle, layoutCourse.obstacles[index]),
    ),
  };
};

const mergeCourseLocalMetadata = (course: Course, cachedCourse?: Course): Course => {
  const courseWithMap = mergeCourseMapLayout(course, cachedCourse);

  return {
    ...courseWithMap,
    reviewComments: mergeCoachCommentsWithLocalMetadata(
      courseWithMap.reviewComments || [],
      cachedCourse?.reviewComments || [],
    ),
  };
};

const mergeCourseWithSubmittedMapLayout = (course: Course, formData: FormData): Course =>
  mergeCourseMapLayout(course, mapFormDataToLocalCourse(formData, course._id));

const mergeCoursesWithCachedMapLayouts = (
  courses: Course[],
  cachedCourses: Course[],
): Course[] =>
  courses.map(course =>
    mergeCourseLocalMetadata(
      course,
      cachedCourses.find(cachedCourse => cachedCourse._id === course._id),
    ),
  );

const buildFormDataFromQueuePayload = (payload: NonNullable<CourseQueueOperation['payload']>) => {
  const coursePayload = payload as CourseQueueCoursePayload;
  const formData = new FormData();
  formData.append('courseDesigner', coursePayload.courseDesigner || '');

  if (coursePayload.userId) {
    formData.append('userId', coursePayload.userId);
  }

  formData.append('date', coursePayload.date);
  formData.append('name', coursePayload.name);
  formData.append('timeAllowed', coursePayload.timeAllowed);
  formData.append('venue', coursePayload.venue);
  formData.append('obstacles', JSON.stringify(coursePayload.obstacles || []));

  if (coursePayload.courseImage?.uri) {
    formData.append('courseImage', {
      uri: coursePayload.courseImage.uri,
      name: coursePayload.courseImage.name,
      type: coursePayload.courseImage.type,
    } as any);
  }

  return formData;
};

const markCachedCommentAsSynced = async (courseId: string, commentId: string) => {
  const cachedCourses = await loadCachedCourses();
  const next = cachedCourses.map(course => {
    if (course._id !== courseId) return course;

    return {
      ...course,
      reviewComments: normalizeCoachComments(course.reviewComments || []).map(comment =>
        comment.id === commentId ? { ...comment, pending: false } : comment,
      ),
    };
  });

  await saveCachedCourses(next);
};

const markCachedReplyAsSynced = async (
  courseId: string,
  parentCommentId: string,
  replyId: string,
) => {
  const cachedCourses = await loadCachedCourses();
  const next = cachedCourses.map(course => {
    if (course._id !== courseId) return course;

    return {
      ...course,
      reviewComments: normalizeCoachComments(course.reviewComments || []).map(comment => ({
        ...comment,
        replies: comment.replies.map(reply =>
          (comment.id === parentCommentId || reply.id === replyId) && reply.id === replyId
            ? { ...reply, pending: false }
            : reply,
        ),
      })),
    };
  });

  await saveCachedCourses(next);
};

const mergeCachedCommentFromServer = async (
  courseId: string,
  localCommentId: string,
  serverComment: Partial<CourseReviewComment> | null | undefined,
) => {
  if (!serverComment) {
    await markCachedCommentAsSynced(courseId, localCommentId);
    return;
  }

  const cachedCourses = await loadCachedCourses();
  const next = cachedCourses.map(course => {
    if (course._id !== courseId) return course;

    return {
      ...course,
      reviewComments: normalizeCoachComments(course.reviewComments || []).map(comment =>
        comment.id === localCommentId
          ? mergeCoachCommentWithServer(comment, serverComment)
          : comment,
      ),
    };
  });

  await saveCachedCourses(next);
};

const loadCachedCourses = async (): Promise<Course[]> => {
  const wmService = getWatermelonService();
  if (!wmService) {
    throw new Error('WatermelonDB service is unavailable');
  }
  return wmService.getCoursesSnapshot();
};

const saveCachedCourses = async (courses: Course[]) => {
  const wmService = getWatermelonService();
  if (!wmService) {
    throw new Error('WatermelonDB service is unavailable');
  }
  await wmService.replaceCoursesSnapshot(courses);
};

const loadQueueState = async (): Promise<QueueStorageState> => {
  const wmService = getWatermelonService();
  if (!wmService) {
    throw new Error('WatermelonDB service is unavailable');
  }
  const snapshot = await wmService.getQueueSnapshot();
  return {
    version: QUEUE_SCHEMA_VERSION,
    items: snapshot.items,
    deadLetter: snapshot.deadLetter,
  };
};

const saveQueue = async (queue: CourseQueueOperation[], deadLetter: CourseQueueOperation[] = []) => {
  const wmService = getWatermelonService();
  if (!wmService) {
    throw new Error('WatermelonDB service is unavailable');
  }
  await wmService.replaceQueueSnapshot(queue, deadLetter);
};

const loadQueue = async (): Promise<CourseQueueOperation[]> => {
  const parsed = await loadQueueState();
  return parsed.items;
};

const isCoursePayload = (payload: any): payload is CourseQueueCoursePayload =>
  payload &&
  typeof payload.name === 'string' &&
  typeof payload.courseDesigner === 'string' &&
  typeof payload.date === 'string' &&
  typeof payload.venue === 'string';

const isCommentPayload = (payload: any): payload is CourseQueueCommentPayload =>
  payload &&
  typeof payload.commentId === 'string' &&
  typeof payload.text === 'string' &&
  typeof payload.author === 'string' &&
  typeof payload.createdAt === 'string';

const isCommentReplyPayload = (payload: any): payload is CourseQueueReplyPayload =>
  payload &&
  typeof payload.parentCommentId === 'string' &&
  typeof payload.replyId === 'string' &&
  typeof payload.text === 'string' &&
  typeof payload.author === 'string' &&
  typeof payload.createdAt === 'string';

const isCommentResolvePayload = (payload: any): payload is CourseQueueResolvePayload =>
  payload &&
  typeof payload.commentId === 'string' &&
  typeof payload.resolved === 'boolean';

const isCommentQueueOperation = (item: CourseQueueOperation) =>
  item.operation === 'comment' ||
  item.operation === 'comment-reply' ||
  item.operation === 'comment-resolve';

const isAlreadySyncedCommentOperation = (
  item: CourseQueueOperation,
  cachedCourses: Course[],
) => {
  const cachedCourse = cachedCourses.find(course => course._id === item.entityId);
  if (!cachedCourse) return false;

  const comments = normalizeCoachComments(cachedCourse.reviewComments || []);

  if (item.operation === 'comment' && isCommentPayload(item.payload)) {
    const comment = comments.find(entry => entry.id === item.payload?.commentId);
    return comment?.pending === false;
  }

  if (item.operation === 'comment-reply' && isCommentReplyPayload(item.payload)) {
    const reply = comments
      .flatMap(comment => comment.replies)
      .find(entry => entry.id === item.payload?.replyId);
    return reply?.pending === false;
  }

  if (item.operation === 'comment-resolve' && isCommentResolvePayload(item.payload)) {
    const comment = comments.find(entry => entry.id === item.payload?.commentId);
    return comment?.pending === false && comment.resolved === item.payload.resolved;
  }

  return false;
};

const pruneAlreadySyncedCommentOperations = async (
  queueState: QueueStorageState,
): Promise<QueueStorageState> => {
  const hasCommentOperations = [...queueState.items, ...queueState.deadLetter].some(isCommentQueueOperation);
  if (!hasCommentOperations) {
    return queueState;
  }

  const cachedCourses = await loadCachedCourses();
  const items = queueState.items.filter(item => !isAlreadySyncedCommentOperation(item, cachedCourses));
  const deadLetter = queueState.deadLetter.filter(
    item => !isAlreadySyncedCommentOperation(item, cachedCourses),
  );

  if (items.length !== queueState.items.length || deadLetter.length !== queueState.deadLetter.length) {
    await saveQueue(items, deadLetter);
  }

  return {
    ...queueState,
    items,
    deadLetter,
  };
};

const createAuthHeaders = async (isFormData = false) => {
  const token = await getToken();

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };

  if (isFormData) {
    headers['Content-Type'] = 'multipart/form-data';
  }

  return headers;
};

const isNetworkError = (error: any) =>
  error?.message === 'Network Error' ||
  error?.message === 'Network request failed' ||
  error?.code === 'ERR_NETWORK';

export const syncPendingCourseOperations = createAsyncThunk<
  {
    remaining: number;
    deadLetterRemaining: number;
    syncedAt: string | null;
    pendingCourseIds: string[];
    deadLetterCourseIds: string[];
  },
  void,
  { state: RootState }
>('course/syncPendingCourseOperations', async (_, { rejectWithValue }) => {
  if (isCourseSyncInProgress) {
    const currentState = await loadQueueState();
    return {
      remaining: currentState.items.length,
      deadLetterRemaining: currentState.deadLetter.length,
      syncedAt: null,
      pendingCourseIds: getQueueCourseIds(currentState.items),
      deadLetterCourseIds: getQueueCourseIds(currentState.deadLetter),
    };
  }

  isCourseSyncInProgress = true;

  try {
    let queueState = await loadQueueState();
    queueState = await pruneAlreadySyncedCommentOperations(queueState);

    const connection = await NetInfo.fetch();
    if (!connection.isConnected) {
      return {
        remaining: queueState.items.length,
        deadLetterRemaining: queueState.deadLetter.length,
        syncedAt: null,
        pendingCourseIds: getQueueCourseIds(queueState.items),
        deadLetterCourseIds: getQueueCourseIds(queueState.deadLetter),
      };
    }

    const headers = await createAuthHeaders();
    const queue = queueState.items;
    const nextQueue: CourseQueueOperation[] = [];
    const nextDeadLetter: CourseQueueOperation[] = [...queueState.deadLetter];
    let syncedOperationsCount = 0;

    for (const item of queue) {
      try {
        if (item.operation === 'create' && isCoursePayload(item.payload)) {
          const formData = buildFormDataFromQueuePayload(item.payload);
          await axios.post(`${API_URL}/create`, formData, {
            headers: {
              ...headers,
              'Content-Type': 'multipart/form-data',
              'X-Idempotency-Key': item.operationId,
            },
          });
        }

        if (item.operation === 'update' && isCoursePayload(item.payload)) {
          const formData = buildFormDataFromQueuePayload(item.payload);
          if (!item.entityId.startsWith('local_')) {
            await axios.put(`${API_URL}/update/${item.entityId}`, formData, {
              headers: {
                ...headers,
                'Content-Type': 'multipart/form-data',
                'X-Idempotency-Key': item.operationId,
              },
            });
          }
        }

        if (item.operation === 'delete') {
          if (!item.entityId.startsWith('local_')) {
            await axios.delete(`${API_URL}/${item.entityId}`, { headers });
          }
        }
        if (item.operation === 'comment' && item.payload) {
          if (!isCommentPayload(item.payload)) {
            throw new Error('Invalid comment payload shape');
          }
          const commentPayload = item.payload;
          if (!item.entityId.startsWith('local_')) {
            const body = {
              id: commentPayload.commentId,
              text: commentPayload.text,
              author: commentPayload.author,
              createdAt: commentPayload.createdAt,
              category: commentPayload.category,
              mentions: commentPayload.mentions || [],
              resolved: Boolean(commentPayload.resolved),
              replies: commentPayload.replies || [],
            };

            let response: any = null;
            try {
              response = await axios.post(`${API_URL}/${item.entityId}/reviews`, body, {
                headers: {
                  ...headers,
                  'X-Idempotency-Key': item.operationId,
                },
              });
            } catch (primaryError: any) {
              response = await axios.post(
                `${API_URL}/reviews/add`,
                {
                  courseId: item.entityId,
                  ...body,
                },
                {
                  headers: {
                    ...headers,
                    'X-Idempotency-Key': item.operationId,
                  },
                },
              );
            }

            const serverComment =
              response?.data?.comment ||
              response?.data?.data?.comment ||
              response?.data?.reviewComment ||
              response?.data?.data?.reviewComment ||
              null;
            await mergeCachedCommentFromServer(item.entityId, commentPayload.commentId, serverComment);
          } else {
            await markCachedCommentAsSynced(item.entityId, commentPayload.commentId);
          }
        }

        if (item.operation === 'comment-reply' && item.payload) {
          if (!isCommentReplyPayload(item.payload)) {
            throw new Error('Invalid comment reply payload shape');
          }

          await markCachedReplyAsSynced(
            item.entityId,
            item.payload.parentCommentId,
            item.payload.replyId,
          );
        }

        if (item.operation === 'comment-resolve' && item.payload) {
          if (!isCommentResolvePayload(item.payload)) {
            throw new Error('Invalid comment resolve payload shape');
          }

          await markCachedCommentAsSynced(item.entityId, item.payload.commentId);
        }
        syncedOperationsCount += 1;
      } catch (error: any) {
        const updatedItem = {
          ...item,
          retryCount: item.retryCount + 1,
        };
        if (updatedItem.retryCount >= MAX_QUEUE_RETRIES) {
          nextDeadLetter.push(updatedItem);
        } else {
          nextQueue.push(updatedItem);
        }
      }
    }

    await saveQueue(nextQueue, nextDeadLetter);
    if (syncedOperationsCount > 0 && nextQueue.length === 0) {
      await addNotificationEvent(
        createSyncSuccessNotificationEvent({
          syncedCount: syncedOperationsCount,
        }),
      );
    }
    return {
      remaining: nextQueue.length,
      deadLetterRemaining: nextDeadLetter.length,
      syncedAt: new Date().toISOString(),
      pendingCourseIds: getQueueCourseIds(nextQueue),
      deadLetterCourseIds: getQueueCourseIds(nextDeadLetter),
    };
  } catch (error: any) {
    return rejectWithValue(error?.response?.data || 'Failed to sync queued operations');
  } finally {
    isCourseSyncInProgress = false;
  }
});

export const requeueDeadLetterCourseOperations = createAsyncThunk<
  {
    moved: number;
    queueSize: number;
    deadLetterRemaining: number;
    pendingCourseIds: string[];
    deadLetterCourseIds: string[];
  },
  void,
  { state: RootState }
>('course/requeueDeadLetterCourseOperations', async () => {
  const queueState = await loadQueueState();
  if (!queueState.deadLetter.length) {
    return {
      moved: 0,
      queueSize: queueState.items.length,
      deadLetterRemaining: 0,
      pendingCourseIds: getQueueCourseIds(queueState.items),
      deadLetterCourseIds: [],
    };
  }

  const retriable = queueState.deadLetter.map(item => ({
    ...item,
    retryCount: 0,
    createdAt: new Date().toISOString(),
  }));

  const nextItems = [...queueState.items, ...retriable];
  await saveQueue(nextItems, []);
  return {
    moved: retriable.length,
    queueSize: nextItems.length,
    deadLetterRemaining: 0,
    pendingCourseIds: getQueueCourseIds(nextItems),
    deadLetterCourseIds: [],
  };
});

export const getAllCourses = createAsyncThunk<Course[], void, { state: RootState }>(
  'course/getAllCourses',
  async (_, { rejectWithValue, dispatch }) => {
    try {
      await dispatch(syncPendingCourseOperations());
      const headers = await createAuthHeaders();
      const response = await axios.get(API_URL, { headers });
      const cachedCourses = await loadCachedCourses();
      const courses = mergeCoursesWithCachedMapLayouts(response.data, cachedCourses);
      await saveCachedCourses(courses);
      return courses;
    } catch (error: any) {
      const cachedCourses = await loadCachedCourses();
      if (cachedCourses.length > 0) {
        return cachedCourses;
      }
      return rejectWithValue(error?.response ? error.response.data : 'Network Error');
    }
  },
);

export const getCoursesByUser = createAsyncThunk<Course[], void, { state: RootState }>(
  'course/getCoursesByUser',
  async (_, { rejectWithValue, dispatch }) => {
    try {
      await dispatch(syncPendingCourseOperations());
      const headers = await createAuthHeaders();
      const response = await axios.get(`${API_URL}/user/token`, { headers });
      const cachedCourses = await loadCachedCourses();
      const courses = mergeCoursesWithCachedMapLayouts(response.data, cachedCourses);
      await saveCachedCourses(courses);
      return courses;
    } catch (error: any) {
      const cachedCourses = await loadCachedCourses();
      if (cachedCourses.length > 0) {
        return cachedCourses;
      }

      return rejectWithValue(error?.response ? error.response.data : 'Network Error');
    }
  },
);

export const createCourse = createAsyncThunk<Course, FormData, { state: RootState }>(
  'course/createCourse',
  async (formData, { rejectWithValue }) => {
    const headers = await createAuthHeaders();

    try {
      const response = await axios.post(`${API_URL}/create`, formData, {
        headers: {
          ...headers,
          'Content-Type': 'multipart/form-data',
        },
      });
      const createdCourse = mergeCourseWithSubmittedMapLayout(response.data, formData);

      const cachedCourses = await loadCachedCourses();
      await saveCachedCourses([...cachedCourses, createdCourse]);
      await addNotificationEvent(
        createCourseAddedNotificationEvent({
          courseId: createdCourse._id,
          courseName: createdCourse.name,
        }),
      );

      return createdCourse;
    } catch (error: any) {
      if (isNetworkError(error)) {
        const localId = createTempId();
        const localCourse = mapFormDataToLocalCourse(formData, localId);
        const queuedPayload = mapFormDataToQueuePayload(formData);

        const queueState = await loadQueueState();
        const queue = queueState.items;
        const hasEquivalentQueuedCreate = queue.some(
          item =>
            item.operation === 'create' &&
            areCoursePayloadsEqual(item.payload as CourseQueueCoursePayload | undefined, queuedPayload),
        );

        if (!hasEquivalentQueuedCreate) {
          queue.push({
            operationId: createTempId(),
            operation: 'create',
            entityId: localId,
            payload: queuedPayload,
            createdAt: new Date().toISOString(),
            retryCount: 0,
          });
        }

        await saveQueue(queue, queueState.deadLetter);

        const cachedCourses = await loadCachedCourses();
        const hasEquivalentLocalCourse = cachedCourses.some(
          course =>
            course.name === localCourse.name &&
            course.courseDesigner === localCourse.courseDesigner &&
            course.date === localCourse.date &&
            course.venue === localCourse.venue &&
            course.timeAllowed === localCourse.timeAllowed &&
            JSON.stringify(course.obstacles || []) === JSON.stringify(localCourse.obstacles || []),
        );
        if (!hasEquivalentLocalCourse) {
          await saveCachedCourses([...cachedCourses, localCourse]);
        }
        await addNotificationEvent(
          createCourseAddedNotificationEvent({
            courseId: localCourse._id,
            courseName: localCourse.name,
          }),
        );

        return localCourse;
      }

      return rejectWithValue(error?.response ? error.response.data : 'Network Error');
    }
  },
);

export const updateCourse = createAsyncThunk<
  Course,
  {
    courseId: string;
    courseData: FormData;
    navigation: any;
    setLoader: any;
    setShowMessage?: (visible: boolean) => void;
    setMessage?: (message: string) => void;
  },
  { state: RootState }
>(
  'course/updateCourse',
  async ({ courseId, courseData, navigation, setLoader, setShowMessage, setMessage }, { rejectWithValue }) => {
    const showModalMessage = (message: string) => {
      if (setMessage) setMessage(message);
      if (setShowMessage) setShowMessage(true);
    };

    try {
      setLoader(true);
      const headers = await createAuthHeaders(true);
      const response = await axios.put(`${API_URL}/update/${courseId}`, courseData, { headers });
      const cachedCourses = await loadCachedCourses();
      const updatedCourse = mergeCourseLocalMetadata(
        mergeCourseWithSubmittedMapLayout(response.data, courseData),
        cachedCourses.find(course => course._id === courseId || course._id === response.data?._id),
      );

      showModalMessage('1:Course details updated successfully.');
      navigation.navigate('Courses');

      const next = cachedCourses.map(course => (course._id === updatedCourse._id ? updatedCourse : course));
      await saveCachedCourses(next);
      await addNotificationEvent(
        createCourseUpdatedNotificationEvent({
          courseId: updatedCourse._id,
          courseName: updatedCourse.name,
        }),
      );

      return updatedCourse;
    } catch (error: any) {
      if (isNetworkError(error)) {
        const queuedPayload = mapFormDataToQueuePayload(courseData);
        const queueState = await loadQueueState();
        const queue = queueState.items;
        queue.push({
          operationId: createTempId(),
          operation: 'update',
          entityId: courseId,
          payload: queuedPayload,
          createdAt: new Date().toISOString(),
          retryCount: 0,
        });
        await saveQueue(queue, queueState.deadLetter);

        const cachedCourses = await loadCachedCourses();
        const updatedLocalCourse = mergeCourseLocalMetadata(
          mapFormDataToLocalCourse(courseData, courseId),
          cachedCourses.find(course => course._id === courseId),
        );
        const next = cachedCourses.map(course => (course._id === courseId ? updatedLocalCourse : course));
        await saveCachedCourses(next);
        await addNotificationEvent(
          createCourseUpdatedNotificationEvent({
            courseId: updatedLocalCourse._id,
            courseName: updatedLocalCourse.name,
          }),
        );

        showModalMessage('1:No internet. Your changes are saved locally and will sync automatically.');
        navigation.navigate('Courses');
        return updatedLocalCourse;
      }

      showModalMessage('2:Failed to update course.');
      return rejectWithValue(error?.response ? error.response.data : 'Network Error');
    } finally {
      setLoader(false);
    }
  },
);

export const deleteCourse = createAsyncThunk<string, string, { state: RootState }>(
  'course/deleteCourse',
  async (courseId, { rejectWithValue }) => {
    try {
      const headers = await createAuthHeaders();
      await axios.delete(`${API_URL}/${courseId}`, { headers });

      const cachedCourses = await loadCachedCourses();
      const deletedCourse = cachedCourses.find(course => course._id === courseId);
      await saveCachedCourses(cachedCourses.filter(course => course._id !== courseId));
      await addNotificationEvent(
        createCourseDeletedNotificationEvent({
          courseId,
          courseName: deletedCourse?.name,
        }),
      );

      return courseId;
    } catch (error: any) {
      if (isNetworkError(error)) {
        const queueState = await loadQueueState();
        const queue = queueState.items;
        queue.push({
          operationId: createTempId(),
          operation: 'delete',
          entityId: courseId,
          createdAt: new Date().toISOString(),
          retryCount: 0,
        });
        await saveQueue(queue, queueState.deadLetter);

        const cachedCourses = await loadCachedCourses();
        const deletedCourse = cachedCourses.find(course => course._id === courseId);
        await saveCachedCourses(cachedCourses.filter(course => course._id !== courseId));
        await addNotificationEvent(
          createCourseDeletedNotificationEvent({
            courseId,
            courseName: deletedCourse?.name,
          }),
        );

        return courseId;
      }

      return rejectWithValue(error?.response ? error.response.data : 'Network Error');
    }
  },
);

export const addCourseReviewComment = createAsyncThunk<
  Course,
  { courseId: string; text: string; author: string; category?: CoachCommentCategory; mentions?: string[] },
  { state: RootState }
>('course/addCourseReviewComment', async ({ courseId, text, author, category, mentions }, { rejectWithValue }) => {
  try {
    const cachedCourses = await loadCachedCourses();
    const trimmedText = text.trim();
    const comment: CourseReviewComment = {
      id: createTempId(),
      text: trimmedText,
      author: author?.trim() || 'Coach',
      createdAt: new Date().toISOString(),
      pending: true,
      category: category || DEFAULT_COACH_COMMENT_CATEGORY,
      mentions: mentions?.length ? mentions : extractCoachMentions(trimmedText),
      resolved: false,
      replies: [],
    };

    const next = cachedCourses.map(course =>
      course._id === courseId
        ? {
            ...course,
            reviewComments: [...(course.reviewComments || []), comment],
          }
        : course,
    );

    await saveCachedCourses(next);

    const queueState = await loadQueueState();
    const queue = queueState.items;
    queue.push({
      operationId: createTempId(),
      operation: 'comment',
      entityId: courseId,
      payload: {
        commentId: comment.id,
        text: comment.text,
        author: comment.author,
        createdAt: comment.createdAt,
        category: comment.category,
        mentions: comment.mentions,
        resolved: comment.resolved,
        replies: comment.replies,
      },
      createdAt: new Date().toISOString(),
      retryCount: 0,
    });
    await saveQueue(queue, queueState.deadLetter);

    const updatedCourse = next.find(course => course._id === courseId);
    if (!updatedCourse) {
      return rejectWithValue('Course not found');
    }

    return updatedCourse;
  } catch (error: any) {
    return rejectWithValue(error?.message || 'Failed to add comment');
  }
});

export const addCourseReviewReply = createAsyncThunk<
  Course,
  { courseId: string; commentId: string; text: string; author: string; mentions?: string[] },
  { state: RootState }
>('course/addCourseReviewReply', async ({ courseId, commentId, text, author, mentions }, { rejectWithValue }) => {
  try {
    const cachedCourses = await loadCachedCourses();
    const trimmedText = text.trim();
    const reply: CourseReviewReply = {
      id: createTempId(),
      text: trimmedText,
      author: author?.trim() || 'Coach',
      createdAt: new Date().toISOString(),
      pending: true,
      mentions: mentions?.length ? mentions : extractCoachMentions(trimmedText),
    };

    const next = cachedCourses.map(course =>
      course._id === courseId
        ? {
            ...course,
            reviewComments: normalizeCoachComments(course.reviewComments || []).map(comment =>
              comment.id === commentId
                ? {
                    ...comment,
                    replies: [...comment.replies, reply],
                  }
                : comment,
            ),
          }
        : course,
    );

    await saveCachedCourses(next);

    const queueState = await loadQueueState();
    const queue = queueState.items;
    queue.push({
      operationId: createTempId(),
      operation: 'comment-reply',
      entityId: courseId,
      payload: {
        parentCommentId: commentId,
        replyId: reply.id,
        text: reply.text,
        author: reply.author,
        createdAt: reply.createdAt,
        mentions: reply.mentions,
      },
      createdAt: new Date().toISOString(),
      retryCount: 0,
    });
    await saveQueue(queue, queueState.deadLetter);

    const updatedCourse = next.find(course => course._id === courseId);
    if (!updatedCourse) {
      return rejectWithValue('Course not found');
    }

    return updatedCourse;
  } catch (error: any) {
    return rejectWithValue(error?.message || 'Failed to add reply');
  }
});

export const toggleCourseReviewResolved = createAsyncThunk<
  Course,
  { courseId: string; commentId: string; resolved: boolean; actor: string },
  { state: RootState }
>('course/toggleCourseReviewResolved', async ({ courseId, commentId, resolved, actor }, { rejectWithValue }) => {
  try {
    const cachedCourses = await loadCachedCourses();
    const changedAt = new Date().toISOString();

    const next = cachedCourses.map(course =>
      course._id === courseId
        ? {
            ...course,
            reviewComments: normalizeCoachComments(course.reviewComments || []).map(comment =>
              comment.id === commentId
                ? {
                    ...comment,
                    resolved,
                    resolvedAt: resolved ? changedAt : undefined,
                    resolvedBy: resolved ? actor?.trim() || 'Coach' : undefined,
                    pending: true,
                  }
                : comment,
            ),
          }
        : course,
    );

    await saveCachedCourses(next);

    const queueState = await loadQueueState();
    const queue = queueState.items;
    queue.push({
      operationId: createTempId(),
      operation: 'comment-resolve',
      entityId: courseId,
      payload: {
        commentId,
        resolved,
        resolvedAt: resolved ? changedAt : undefined,
        resolvedBy: resolved ? actor?.trim() || 'Coach' : undefined,
      },
      createdAt: changedAt,
      retryCount: 0,
    });
    await saveQueue(queue, queueState.deadLetter);

    const updatedCourse = next.find(course => course._id === courseId);
    if (!updatedCourse) {
      return rejectWithValue('Course not found');
    }

    return updatedCourse;
  } catch (error: any) {
    return rejectWithValue(error?.message || 'Failed to update comment');
  }
});

const initialState: CourseState = {
  courses: [],
  status: 'idle',
  error: null,
  syncPendingCount: 0,
  deadLetterCount: 0,
  syncPendingCourseIds: [],
  syncDeadLetterCourseIds: [],
  syncLastSuccessAt: null,
  syncError: null,
};

const courseSlice = createSlice({
  name: 'course',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(getAllCourses.fulfilled, (state, action: PayloadAction<Course[]>) => {
        state.courses = action.payload;
        state.status = 'succeeded';
      })
      .addCase(getAllCourses.pending, state => {
        state.status = 'loading';
      })
      .addCase(getAllCourses.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      .addCase(getCoursesByUser.fulfilled, (state, action: PayloadAction<Course[]>) => {
        state.courses = action.payload.length > 0 ? action.payload : [];
        state.status = 'succeeded';
      })
      .addCase(getCoursesByUser.pending, state => {
        state.status = 'loading';
      })
      .addCase(getCoursesByUser.rejected, (state, action) => {
        state.status = 'failed';
        state.courses = [];
        state.error = action.payload as string;
      })
      .addCase(createCourse.fulfilled, (state, action: PayloadAction<Course>) => {
        state.courses.push(action.payload);
        state.status = 'succeeded';
      })
      .addCase(createCourse.pending, state => {
        state.status = 'loading';
      })
      .addCase(createCourse.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      .addCase(updateCourse.fulfilled, (state, action: PayloadAction<Course>) => {
        const index = state.courses.findIndex(course => course._id === action.payload._id);
        if (index >= 0) {
          state.courses[index] = action.payload;
        }
      })
      .addCase(updateCourse.pending, state => {
        state.status = 'loading';
      })
      .addCase(updateCourse.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      .addCase(deleteCourse.fulfilled, (state, action: PayloadAction<string>) => {
        state.courses = state.courses.filter(course => course._id !== action.payload);
      })
      .addCase(deleteCourse.pending, state => {
        state.status = 'loading';
      })
      .addCase(deleteCourse.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      .addCase(addCourseReviewComment.fulfilled, (state, action: PayloadAction<Course>) => {
        const index = state.courses.findIndex(course => course._id === action.payload._id);
        if (index >= 0) {
          state.courses[index] = action.payload;
        }
      })
      .addCase(addCourseReviewReply.fulfilled, (state, action: PayloadAction<Course>) => {
        const index = state.courses.findIndex(course => course._id === action.payload._id);
        if (index >= 0) {
          state.courses[index] = action.payload;
        }
      })
      .addCase(toggleCourseReviewResolved.fulfilled, (state, action: PayloadAction<Course>) => {
        const index = state.courses.findIndex(course => course._id === action.payload._id);
        if (index >= 0) {
          state.courses[index] = action.payload;
        }
      })
      .addCase(syncPendingCourseOperations.fulfilled, (state, action) => {
        state.syncPendingCount = action.payload.remaining;
        state.deadLetterCount = action.payload.deadLetterRemaining;
        state.syncPendingCourseIds = action.payload.pendingCourseIds;
        state.syncDeadLetterCourseIds = action.payload.deadLetterCourseIds;
        state.syncError = null;
        if (action.payload.syncedAt) {
          state.syncLastSuccessAt = action.payload.syncedAt;
        }
      })
      .addCase(syncPendingCourseOperations.rejected, (state, action) => {
        state.syncError = (action.payload as string) || 'Sync failed';
      })
      .addCase(requeueDeadLetterCourseOperations.fulfilled, (state, action) => {
        state.syncPendingCount = action.payload.queueSize;
        state.deadLetterCount = action.payload.deadLetterRemaining;
        state.syncPendingCourseIds = action.payload.pendingCourseIds;
        state.syncDeadLetterCourseIds = action.payload.deadLetterCourseIds;
      });
  },
});

export default courseSlice.reducer;
