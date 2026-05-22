import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const COURSE_TABLE = 'courses';
export const COURSE_SYNC_QUEUE_TABLE = 'course_sync_queue';

export const databaseSchema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: COURSE_TABLE,
      columns: [
        { name: 'server_id', type: 'string', isIndexed: true, isOptional: true },
        { name: 'name', type: 'string' },
        { name: 'course_designer', type: 'string' },
        { name: 'date', type: 'string' },
        { name: 'venue', type: 'string' },
        { name: 'time_allowed', type: 'string' },
        { name: 'obstacles_json', type: 'string' },
        { name: 'course_image_uri', type: 'string', isOptional: true },
        { name: 'review_comments_json', type: 'string', isOptional: true },
        { name: 'is_deleted', type: 'boolean' },
        { name: 'updated_at_iso', type: 'string' },
      ],
    }),
    tableSchema({
      name: COURSE_SYNC_QUEUE_TABLE,
      columns: [
        { name: 'operation_id', type: 'string', isIndexed: true },
        { name: 'operation', type: 'string' },
        { name: 'entity_id', type: 'string', isIndexed: true },
        { name: 'payload_json', type: 'string', isOptional: true },
        { name: 'retry_count', type: 'number' },
        { name: 'created_at_iso', type: 'string' },
        { name: 'dead_letter', type: 'boolean' },
      ],
    }),
  ],
});
