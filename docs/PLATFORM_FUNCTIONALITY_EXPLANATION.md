# CoursePlan Platform and Functionality

## Platform Overview
CoursePlan is a React Native mobile app for Android and iOS focused on horse-jumping course planning, tracking, and coach collaboration.

Core stack:
- React Native UI
- Redux Toolkit for state management
- React Navigation for app flow
- Axios for backend API communication
- AsyncStorage + NetInfo for offline-first behavior

## App Architecture

### Root Composition
- Root setup is in `app/app.tsx`:
  - `SafeAreaProvider`
  - `GestureHandlerRootView`
  - Redux `Provider`
  - `EdgeToEdgeScreen`
  - `AppNavigator`

### Navigation Model
- `mainStack.tsx`: auth gate based on token presence.
- If authenticated: routes to bottom tabs.
- If not authenticated: routes to auth stack.

Auth stack (`authStack.tsx`):
- Video (entry)
- Login
- SignUp
- ForgotPassword
- ResetPassword
- PrivacyPolicy

Main tabs (`tab.tsx`):
- Course stack
- Profile stack
- Notification
- Setting stack

Course stack (`courseStack.tsx`):
- Courses list
- Course details
- Add course
- Edit course

## Authentication and Session

Main behavior in `app/redux/features/userSlice.ts` and `app/services/AuthService.ts`:
- Email/password signup and login via `/users/register` and `/users/login`.
- Email confirmation key flow after signup:
  - signup requests confirmation key email
  - user enters key in `EmailConfirmation` screen
  - app confirms key before normal login flow
- Social auth integrations for Google and Apple.
- Token persisted in AsyncStorage key `userToken`.
- Startup token load (`loadTokenFromStorage`) controls authenticated routing.
- Logout clears token and user data from AsyncStorage.

## Core Course Functionality

Main behavior in `app/redux/features/courseSlice.ts` and course screens:
- Fetch courses (all or by current user).
- Create, update, delete course records.
- Each course includes:
  - `_id`
  - `name`
  - `courseDesigner`
  - `date`
  - `venue`
  - `timeAllowed`
  - `obstacles`
  - `courseImage`
  - optional `reviewComments`

Courses screen capabilities (`Courses.tsx`):
- List courses
- Pull-to-refresh
- Search by course name
- Open details on tap
- Edit/delete on long press
- Show sync status (pending count, last sync, retry/requeue actions)

## Offline-First Sync System

Implemented in `courseSlice.ts` with persistent storage and replay logic.
Current production flow uses WatermelonDB for offline queue + cache persistence.

### Local Persistence Keys
- `offline_courses_cache_v1`: cached course list.
- `offline_courses_queue_v1`: queued operations and dead-letter state.

### Queue Operation Types
- `create`
- `update`
- `delete`
- `comment`

### Offline Behavior
- If network request fails with network errors:
  - create/update/delete/comment are stored in queue.
  - local cache updates immediately for responsive UX.
- Local-only IDs are generated with prefix `local_...`.

### Sync Worker
- `syncPendingCourseOperations`:
  - checks connectivity via NetInfo.
  - replays queued operations when online.
  - uses `X-Idempotency-Key` for safe retries on write endpoints.
  - updates `syncPendingCount`, `syncLastSuccessAt`, and `syncError`.

### Retry and Dead-Letter
- `retryCount` increments on failed replay.
- after max retries (`MAX_QUEUE_RETRIES = 10`), items move to dead-letter.
- `requeueDeadLetterCourseOperations` re-adds dead-letter items to active queue.

## Coach Review Comments

Comment flow in `courseSlice.ts`:
- User adds a comment locally (marked `pending: true`).
- Comment operation is queued offline-first.
- Sync attempts:
  1. `POST /courses/:courseId/reviews` (primary)
  2. `POST /courses/reviews/add` (fallback)
- On success, local pending comment is reconciled with server response:
  - server `id`
  - canonical `createdAt`
  - `pending` set to `false`

## API and Environment Constants

Defined in `app/utils/constants.ts`:
- `BaseUrlLive = https://coursewalk.inovat8.com/api/`
- `BaseUrlLocal = http://192.168.0.208:5000/api/`
- current app uses `BaseUrl = BaseUrlLive`

Other constants include:
- named screen routes
- typography/font keys
- obstacle/fence domain options

## Data/Backend Readiness Direction

`docs/DB_FUTURE_PROOF_CHECKLIST.md` captures backend expectations:
- schema timestamps + soft-delete
- constraints and indexes
- reversible migrations
- API contract consistency
- idempotency support
- optimistic conflict handling
- security/privacy controls
- observability and release gates

## Existing Test Coverage

`__tests__/courseOfflineQueue.test.ts` verifies:
- offline queueing for create/update/delete/comment
- local cache updates during offline writes
- replay and queue drain on reconnect
- sync failure state + recovery
- review endpoint fallback path
- dead-letter move and requeue flow

This validates the core reliability model for real-world low-connectivity usage.

## WatermelonDB Offline Sync (Phase 1 Scaffolding)

WatermelonDB groundwork has been added for future migration from AsyncStorage queue/cache:
- `app/database/schema.ts` defines:
  - `courses` table
  - `course_sync_queue` table
- `app/database/models/` includes:
  - `CourseModel`
  - `CourseSyncQueueModel`
- `app/database/index.ts` initializes a SQLite-backed WatermelonDB instance.
- `app/services/WatermelonCourseSyncService.ts` provides:
  - local course upsert
  - sync operation enqueue
  - pending queue fetch

Behavior note:
- Existing user-visible offline sync behavior is unchanged.
- `courseSlice.ts` now reads/writes offline course cache and queue via WatermelonDB only.
- Runtime performs a WatermelonDB health probe (`assertWatermelonDbHealth`) and logs setup/health errors explicitly.
