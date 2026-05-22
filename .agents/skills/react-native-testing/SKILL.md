# react-native-testing

Purpose: Add and maintain reliable tests for React Native app behavior.

## Use When

- Creating tests for screens, reducers, async thunks, and services.
- Preventing regressions in login/signup/reset/course flows.

## Test Scope Priorities

1. Redux slices and async thunks (`app/redux/features`).
2. Auth and service logic (`app/services`, `app/utils`).
3. Screen behavior for critical user paths.

## Guidelines

- Use Jest and existing mocks in `__mocks__/`.
- Prefer deterministic tests over snapshot-heavy tests.
- Mock network and storage boundaries.
- Assert behavior and state transitions, not internal implementation details.

## Minimum Coverage Targets

- Auth happy and failure paths.
- Network error handling messages.
- Permission-gated flows.

## Output Checklist

- New tests are isolated and deterministic.
- Existing tests continue to pass.
- Test names explain user behavior clearly.
