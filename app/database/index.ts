import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { CourseModel } from './models/CourseModel';
import { CourseSyncQueueModel } from './models/CourseSyncQueueModel';
import { COURSE_SYNC_QUEUE_TABLE, COURSE_TABLE, databaseSchema } from './schema';

const adapter = new SQLiteAdapter({
  schema: databaseSchema,
  dbName: 'courseplan_offline_v1',
  jsi: true,
  onSetUpError: error => {
    console.error('WatermelonDB setup error', error);
  },
});

export const appDatabase = new Database({
  adapter,
  modelClasses: [CourseModel, CourseSyncQueueModel],
});

export const assertWatermelonDbHealth = async () => {
  const coursesCount = await appDatabase.get(COURSE_TABLE).query().fetchCount();
  const queueCount = await appDatabase.get(COURSE_SYNC_QUEUE_TABLE).query().fetchCount();
  return { coursesCount, queueCount };
};
