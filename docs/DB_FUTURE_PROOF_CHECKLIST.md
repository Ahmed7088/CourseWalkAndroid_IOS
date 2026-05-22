# DB Future-Proof Checklist (Client + Backend)

## Scope
This checklist is designed for CoursePlan backend/database teams to validate production readiness, scalability, and long-term maintainability.

## 1) Schema and Data Modeling
- Use explicit `createdAt`, `updatedAt`, and soft-delete field (`deletedAt` or `isDeleted`) on primary entities.
- Add entity versioning (`version` or `rowVersion`) for optimistic concurrency on updates.
- Keep normalized references for users, courses, and review comments.
- Define clear ownership fields: `course.userId`, `review.authorId`.

## 2) Constraints
- Enforce primary keys and foreign keys at DB level.
- Add unique constraints where business identity requires it.
- Validate non-nullability for required fields (`name`, `date`, `venue`, `timeAllowed`).
- Use check constraints for controlled enums/status values.

## 3) Indexing
- Index all frequent filters/sorts:
  - `courses.userId`
  - `courses.updatedAt`
  - `reviews.courseId`
  - `reviews.createdAt`
- Add compound indexes for query patterns (for example `userId + updatedAt DESC`).

## 4) Migration Safety
- Every schema change must be migration-based and reversible.
- Avoid destructive migrations without data backfills and verification jobs.
- Ensure old app versions remain compatible during rollout windows.

## 5) API Contract Stability
- Keep response schema versioned and documented.
- Return consistent comment DTO from all review endpoints.
- Include server IDs and canonical timestamps in write responses.

## 6) Idempotency and Offline Replay
- Accept client idempotency keys (for example `X-Idempotency-Key`) for write endpoints.
- Store replay-safe write logs or dedupe keys server-side.
- Ensure repeated request handling is safe for create/update/comment actions.

## 7) Conflict Handling
- Use optimistic locking (`version`) on update endpoints.
- Return conflict metadata on collisions (`409` + latest entity payload).
- Define merge rules for offline-first clients.

## 8) Security and Privacy
- Encrypt sensitive data at rest and in transit.
- Never store social provider raw secrets in plain text.
- Add retention and purge policies for PII.
- Audit and redact sensitive logs.

## 9) Observability
- Add metrics for write errors, conflict rates, and replay retries.
- Track queue replay success/failure by endpoint.
- Emit structured errors with correlation IDs.

## 10) Scale Readiness
- Validate read/write latency under realistic concurrent load.
- Partition/archive high-growth tables if needed (reviews/activity logs).
- Add backup and restore drills with RPO/RTO targets.

## 11) Practical Minimum for Current CoursePlan Features
- Review endpoints:
  - `POST /courses/:courseId/reviews`
  - Optional fallback `POST /courses/reviews/add`
  - `GET /courses/:courseId/reviews`
- Required response on review create:
  - `id`
  - `text`
  - `author`
  - `createdAt`
- Support idempotency key on both endpoints.

## 12) Release Gate
Release should be blocked unless:
- migrations applied cleanly in staging
- rollback path verified
- conflict handling tested
- idempotency replay tested
- backup/restore tested
