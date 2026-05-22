import { Model } from '@nozbe/watermelondb';
import { COURSE_SYNC_QUEUE_TABLE } from '../schema';

export class CourseSyncQueueModel extends Model {
  static table = COURSE_SYNC_QUEUE_TABLE;

  get operationId(): string {
    return ((this as any)._raw.operation_id as string) ?? '';
  }
  set operationId(value: string) {
    (this as any)._raw.operation_id = value;
  }

  get operation(): string {
    return ((this as any)._raw.operation as string) ?? '';
  }
  set operation(value: string) {
    (this as any)._raw.operation = value;
  }

  get entityId(): string {
    return ((this as any)._raw.entity_id as string) ?? '';
  }
  set entityId(value: string) {
    (this as any)._raw.entity_id = value;
  }

  get payloadJson(): string | null {
    return ((this as any)._raw.payload_json as string) ?? null;
  }
  set payloadJson(value: string | null) {
    (this as any)._raw.payload_json = value;
  }

  get retryCount(): number {
    return Number((this as any)._raw.retry_count ?? 0);
  }
  set retryCount(value: number) {
    (this as any)._raw.retry_count = value;
  }

  get createdAtIso(): string {
    return ((this as any)._raw.created_at_iso as string) ?? '';
  }
  set createdAtIso(value: string) {
    (this as any)._raw.created_at_iso = value;
  }

  get deadLetter(): boolean {
    return Boolean((this as any)._raw.dead_letter);
  }
  set deadLetter(value: boolean) {
    (this as any)._raw.dead_letter = value ? 1 : 0;
  }
}
