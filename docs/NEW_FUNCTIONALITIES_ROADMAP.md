# CoursePlan New Functionality Roadmap

## Objective
This document outlines high-impact new functionality that can be added to CoursePlan without disrupting current behavior. It is organized for practical execution in phases.

## Product Goals
- Improve reliability in real-world riding environments (often low connectivity).
- Increase collaboration value for riders, coaches, and teams.
- Improve retention via actionable insights and reminders.
- Strengthen security and release confidence.

## Current Constraints (Observed)
- Network-first flows with limited offline support.
- Auth logic is spread across multiple files.
- Minimal automated coverage for critical paths.
- Sensitive flows (auth/session) can be hardened.

## Proposed Features (Prioritized)

### 1) Offline-First Courses (Priority: P0)
#### User value
Users can create/edit/view courses during poor or no internet and sync automatically later.

#### Scope
- Local cache for courses and profile metadata.
- Offline create/update/delete queue.
- Background sync on reconnect.
- Conflict resolution rules.

#### Technical approach
- Add local persistence layer (AsyncStorage initially; consider SQLite later).
- Introduce sync queue model:
  - `operationId`
  - `entityType` (`course`)
  - `entityId`
  - `operation` (`create|update|delete`)
  - `payload`
  - `createdAt`
  - `retryCount`
  - `status`
- Hook into NetInfo to trigger sync worker.
- Add deterministic conflict strategy (server-wins or last-write-wins with timestamps).

#### Acceptance criteria
- User can create/edit course offline.
- Local changes visible instantly.
- Changes sync automatically on reconnect.
- Clear error UI for failed sync items.

#### Risks
- Conflict edge cases.
- Queue corruption if app is force-closed during write.

#### Mitigation
- Atomic queue writes.
- Idempotent server endpoints where possible.
- Retry backoff with max attempts.

---

### 2) Coach Review Workflow (Priority: P0)
#### User value
Coaches can review rider courses, annotate obstacles, and provide structured feedback.

#### Scope
- Share course with coach.
- Threaded comments and point annotations.
- Review status (`pending`, `reviewed`, `needs_changes`).

#### Technical approach
- Extend course schema with `sharedWith` and `reviews`.
- Add UI sections in course detail screen:
  - Comments list
  - Add annotation/comment
  - Status controls
- Permissions model:
  - Rider: owner edit rights
  - Coach: comment/review rights

#### Acceptance criteria
- Coach can comment and mark review status.
- Rider receives review updates.
- Permission boundaries enforced.

#### Risks
- Role management complexity.
- Notification spam.

#### Mitigation
- Simple role model v1.
- Debounced/batched notifications.

---

### 3) Security Hardening (Priority: P1)
#### User value
Improves trust and protects account/session data.

#### Scope
- Social auth token verification flow.
- Reduce sensitive storage exposure.
- Log redaction and error message hygiene.

#### Technical approach
- Replace social `user.id as password` pattern with provider token exchange.
- Server verifies Google/Apple token and issues app token.
- Store only required token/user metadata.
- Remove credentials and sensitive logs.

#### Acceptance criteria
- Social login works with token verification.
- No sensitive logs in production paths.
- Session behavior remains stable.

---

### 4) Analytics & Insights (Priority: P1)
#### User value
Helps riders improve with measurable progress indicators.

#### Scope
- Session/course completion metrics.
- Fault hotspots by obstacle type.
- Weekly progress summary.

#### Technical approach
- Add events model for course attempts.
- Compute aggregates in-app for v1; move to backend aggregation later.
- Add dashboard cards in profile or course tab.

#### Acceptance criteria
- Metrics visible and understandable.
- No significant UI lag on older devices.

---

### 5) Enhanced Export + Share (Priority: P2)
#### User value
Professional sharing with teams, event staff, and coaches.

#### Scope
- Branded PDF export.
- Include notes, annotations, date/time, rider name.
- Optional QR code deeplink to course.

#### Technical approach
- Reuse `react-native-html-to-pdf` flow.
- Add export templates and theme variants.

#### Acceptance criteria
- PDF layout stable across Android/iOS.
- Share workflow reliable from course detail.

---

### 6) Smart Notifications (Priority: P2)
#### User value
Keeps riders engaged with useful reminders and updates.

#### Scope
- Training reminders.
- Review-completed alerts.
- Sync failure reminders for offline queue.

#### Technical approach
- Local notifications first.
- Push-ready event model for future backend integration.

#### Acceptance criteria
- Notification controls per type.
- No duplicate noisy notifications.

## Phased Delivery Plan

### Phase 1 (2 Weeks) - Reliability + Collaboration Foundation
- Offline-first read/write cache for courses.
- Basic sync queue with retry.
- Coach comments and review status.
- Regression tests for auth/course critical flows.

### Phase 2 (2-4 Weeks) - Security + Insights
- Social token verification migration.
- Session/logging hardening.
- Initial analytics cards and event tracking.

### Phase 3 (2 Weeks) - Export + Engagement
- Enhanced PDF exports.
- Smart notification center and preferences.

## Suggested Backlog (Engineering Tasks)

### Epic A: Offline-first
1. Define local course and sync queue schema.
2. Add repository layer for local+remote merge.
3. Add sync worker with retry/backoff.
4. Add sync status badges in UI.
5. Add tests for offline create/update/delete and conflict behavior.

### Epic B: Coach review
1. Add review API contract and client service.
2. Add comment timeline UI.
3. Add obstacle annotation capability.
4. Add permissions checks.
5. Add tests for role-based actions.

### Epic C: Security hardening
1. Refactor social auth request model.
2. Add backend token exchange endpoint integration.
3. Remove sensitive logs.
4. Verify token lifecycle/logout behavior.
5. Add negative-path tests.

## Non-Functional Requirements
- No breaking changes to existing navigation and core flows.
- Android and iOS parity for all new features.
- Feature-flag rollout for each major capability.
- Add telemetry for sync failures and crash-prone flows.

## Feature Flags (Recommended)
- `feature_offline_courses`
- `feature_coach_reviews`
- `feature_security_token_exchange`
- `feature_analytics_dashboard`
- `feature_enhanced_export`
- `feature_smart_notifications`

## QA Strategy
- Smoke tests on login/signup/course CRUD.
- Offline mode test matrix:
  - airplane mode create/edit/delete
  - reconnect sync
  - conflict scenario
- Role-based review tests (rider vs coach).
- Export verification with different content lengths.

## Success Metrics
- Course creation success rate (online/offline).
- Sync success rate and median sync latency.
- Weekly active users using review/comments.
- Crash-free sessions.
- Export/share completion rate.

## Recommended Immediate Start
Start with:
1. Offline-first core (schema + queue + sync worker).
2. Coach review comments (minimal but complete vertical slice).

This sequence gives the strongest user impact with manageable implementation risk.
