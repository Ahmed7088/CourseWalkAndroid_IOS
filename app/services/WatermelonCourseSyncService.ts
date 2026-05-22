import { Q } from '@nozbe/watermelondb';
import { appDatabase, assertWatermelonDbHealth } from '../database';
import { CourseModel } from '../database/models/CourseModel';
import { CourseSyncQueueModel } from '../database/models/CourseSyncQueueModel';
import { COURSE_SYNC_QUEUE_TABLE, COURSE_TABLE } from '../database/schema';
import type { CoachCollaborationComment } from '../utils/coachCollaboration';

export type OfflineCourseOperationType = 'create' | 'update' | 'delete' | 'comment' | 'comment-reply' | 'comment-resolve';

export interface OfflineQueueOperation {
  operationId: string;
  operation: OfflineCourseOperationType;
  entityId: string;
  payload?: unknown;
  createdAt: string;
  retryCount: number;
  deadLetter?: boolean;
}

export interface OfflineCourseObstacle {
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

export interface OfflineCourseReviewComment extends CoachCollaborationComment {}

export interface OfflineCourseSnapshot {
  _id: string;
  name: string;
  courseDesigner: string;
  date: string;
  venue: string;
  timeAllowed: string;
  obstacles: OfflineCourseObstacle[];
  courseImage: string;
  reviewComments?: OfflineCourseReviewComment[];
}

export interface OfflineQueueSnapshotState {
  items: OfflineQueueOperation[];
  deadLetter: OfflineQueueOperation[];
}

export interface PersistedCourseRecord {
  id: string;
  serverId?: string | null;
  name: string;
  courseDesigner: string;
  date: string;
  venue: string;
  timeAllowed: string;
  obstaclesJson: string;
  courseImageUri?: string | null;
  reviewCommentsJson?: string | null;
  isDeleted?: boolean;
}

const coursesCollection = appDatabase.get<CourseModel>(COURSE_TABLE);
const queueCollection = appDatabase.get<CourseSyncQueueModel>(COURSE_SYNC_QUEUE_TABLE);

export const WatermelonCourseSyncService = {
  async getCoursesSnapshot(): Promise<OfflineCourseSnapshot[]> {
    const rows = await coursesCollection.query().fetch();
    return rows
      .filter(row => !row.isDeleted)
      .map(row => {
        let obstacles: OfflineCourseObstacle[] = [];
        let reviewComments: OfflineCourseReviewComment[] = [];

        try {
          obstacles = row.obstaclesJson ? JSON.parse(row.obstaclesJson) : [];
        } catch {
          obstacles = [];
        }

        try {
          reviewComments = row.reviewCommentsJson ? JSON.parse(row.reviewCommentsJson) : [];
        } catch {
          reviewComments = [];
        }

        return {
          _id: row.serverId || row.id,
          name: row.name,
          courseDesigner: row.courseDesigner,
          date: row.date,
          venue: row.venue,
          timeAllowed: row.timeAllowed,
          obstacles,
          courseImage: row.courseImageUri || '',
          reviewComments,
        };
      });
  },

  async upsertCourses(courses: PersistedCourseRecord[]) {
    await appDatabase.write(async () => {
      for (const course of courses) {
        const existing = course.serverId
          ? await coursesCollection.query(Q.where('server_id', course.serverId)).fetch()
          : [];

        if (existing.length > 0) {
          await existing[0].update(record => {
            record.name = course.name;
            record.courseDesigner = course.courseDesigner;
            record.date = course.date;
            record.venue = course.venue;
            record.timeAllowed = course.timeAllowed;
            record.obstaclesJson = course.obstaclesJson;
            record.courseImageUri = course.courseImageUri ?? null;
            record.reviewCommentsJson = course.reviewCommentsJson ?? null;
            record.isDeleted = course.isDeleted ?? false;
            record.updatedAtIso = new Date().toISOString();
          });
          continue;
        }

        await coursesCollection.create(record => {
          record.serverId = course.serverId ?? null;
          record.name = course.name;
          record.courseDesigner = course.courseDesigner;
          record.date = course.date;
          record.venue = course.venue;
          record.timeAllowed = course.timeAllowed;
          record.obstaclesJson = course.obstaclesJson;
          record.courseImageUri = course.courseImageUri ?? null;
          record.reviewCommentsJson = course.reviewCommentsJson ?? null;
          record.isDeleted = course.isDeleted ?? false;
          record.updatedAtIso = new Date().toISOString();
        });
      }
    });
  },

  async replaceCoursesSnapshot(courses: OfflineCourseSnapshot[]) {
    await appDatabase.write(async () => {
      const all = await coursesCollection.query().fetch();
      for (const row of all) {
        await row.destroyPermanently();
      }

      for (const course of courses) {
        await coursesCollection.create(record => {
          record.serverId = course._id.startsWith('local_') ? null : course._id;
          record.name = course.name;
          record.courseDesigner = course.courseDesigner;
          record.date = course.date;
          record.venue = course.venue;
          record.timeAllowed = course.timeAllowed;
          record.obstaclesJson = JSON.stringify(course.obstacles || []);
          record.courseImageUri = course.courseImage || null;
          record.reviewCommentsJson = JSON.stringify(course.reviewComments || []);
          record.isDeleted = false;
          record.updatedAtIso = new Date().toISOString();
        });
      }
    });
  },

  async enqueueOperation(operation: OfflineQueueOperation) {
    await appDatabase.write(async () => {
      await queueCollection.create(record => {
        record.operationId = operation.operationId;
        record.operation = operation.operation;
        record.entityId = operation.entityId;
        record.payloadJson = operation.payload ? JSON.stringify(operation.payload) : null;
        record.retryCount = operation.retryCount;
        record.createdAtIso = operation.createdAt;
        record.deadLetter = operation.deadLetter ?? false;
      });
    });
  },

  async getPendingQueue(): Promise<OfflineQueueOperation[]> {
    const rows = await queueCollection.query(Q.where('dead_letter', false)).fetch();
    return rows.map(item => ({
      operationId: item.operationId,
      operation: item.operation as OfflineCourseOperationType,
      entityId: item.entityId,
      payload: item.payloadJson ? JSON.parse(item.payloadJson) : undefined,
      createdAt: item.createdAtIso,
      retryCount: item.retryCount,
      deadLetter: item.deadLetter,
    }));
  },

  async getQueueSnapshot(): Promise<OfflineQueueSnapshotState> {
    const rows = await queueCollection.query().fetch();
    const mapped = rows.map(item => ({
      operationId: item.operationId,
      operation: item.operation as OfflineCourseOperationType,
      entityId: item.entityId,
      payload: item.payloadJson ? JSON.parse(item.payloadJson) : undefined,
      createdAt: item.createdAtIso,
      retryCount: item.retryCount,
      deadLetter: item.deadLetter,
    }));

    return {
      items: mapped.filter(item => !item.deadLetter),
      deadLetter: mapped.filter(item => item.deadLetter),
    };
  },

  async replaceQueueSnapshot(items: OfflineQueueOperation[], deadLetterItems: OfflineQueueOperation[] = []) {
    await appDatabase.write(async () => {
      const all = await queueCollection.query().fetch();
      for (const row of all) {
        await row.destroyPermanently();
      }

      const writeItem = async (item: OfflineQueueOperation, deadLetter: boolean) => {
        await queueCollection.create(record => {
          record.operationId = item.operationId;
          record.operation = item.operation;
          record.entityId = item.entityId;
          record.payloadJson = item.payload ? JSON.stringify(item.payload) : null;
          record.retryCount = item.retryCount;
          record.createdAtIso = item.createdAt;
          record.deadLetter = deadLetter;
        });
      };

      for (const item of items) {
        await writeItem(item, false);
      }
      for (const item of deadLetterItems) {
        await writeItem(item, true);
      }
    });
  },
};

export { assertWatermelonDbHealth };

export const __wmTestHooks = undefined;
