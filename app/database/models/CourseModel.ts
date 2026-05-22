import { Model } from '@nozbe/watermelondb';
import { COURSE_TABLE } from '../schema';

export class CourseModel extends Model {
  static table = COURSE_TABLE;

  get serverId(): string | null {
    return ((this as any)._raw.server_id as string) ?? null;
  }
  set serverId(value: string | null) {
    (this as any)._raw.server_id = value;
  }

  get name(): string {
    return ((this as any)._raw.name as string) ?? '';
  }
  set name(value: string) {
    (this as any)._raw.name = value;
  }

  get courseDesigner(): string {
    return ((this as any)._raw.course_designer as string) ?? '';
  }
  set courseDesigner(value: string) {
    (this as any)._raw.course_designer = value;
  }

  get date(): string {
    return ((this as any)._raw.date as string) ?? '';
  }
  set date(value: string) {
    (this as any)._raw.date = value;
  }

  get venue(): string {
    return ((this as any)._raw.venue as string) ?? '';
  }
  set venue(value: string) {
    (this as any)._raw.venue = value;
  }

  get timeAllowed(): string {
    return ((this as any)._raw.time_allowed as string) ?? '';
  }
  set timeAllowed(value: string) {
    (this as any)._raw.time_allowed = value;
  }

  get obstaclesJson(): string {
    return ((this as any)._raw.obstacles_json as string) ?? '[]';
  }
  set obstaclesJson(value: string) {
    (this as any)._raw.obstacles_json = value;
  }

  get courseImageUri(): string | null {
    return ((this as any)._raw.course_image_uri as string) ?? null;
  }
  set courseImageUri(value: string | null) {
    (this as any)._raw.course_image_uri = value;
  }

  get reviewCommentsJson(): string | null {
    return ((this as any)._raw.review_comments_json as string) ?? null;
  }
  set reviewCommentsJson(value: string | null) {
    (this as any)._raw.review_comments_json = value;
  }

  get isDeleted(): boolean {
    return Boolean((this as any)._raw.is_deleted);
  }
  set isDeleted(value: boolean) {
    (this as any)._raw.is_deleted = value ? 1 : 0;
  }

  get updatedAtIso(): string {
    return ((this as any)._raw.updated_at_iso as string) ?? '';
  }
  set updatedAtIso(value: string) {
    (this as any)._raw.updated_at_iso = value;
  }
}
