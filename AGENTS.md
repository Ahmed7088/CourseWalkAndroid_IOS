# Agent Skills For CoursePlan

This repository includes local skills for coding agents. These skills are documentation-only and must not change runtime behavior unless explicitly requested.

## Skill Locations

- `.agents/skills/react-native-core/SKILL.md`
- `.agents/skills/react-native-testing/SKILL.md`
- `.agents/skills/react-native-performance/SKILL.md`
- `.agents/skills/react-native-release/SKILL.md`
- `.agents/skills/react-native-security/SKILL.md`

## Activation Guidance

Use these skills when working on React Native code in `app/`, `android/`, and `ios/`.

- Use `react-native-core` for feature work, architecture consistency, and native-safe changes.
- Use `react-native-testing` for unit/integration test creation and reliability improvements.
- Use `react-native-performance` for startup, rendering, list, and bundle performance work.
- Use `react-native-release` for versioning, signing checks, packaging, and smoke validation.
- Use `react-native-security` for auth/token/storage/permissions hardening and security reviews.

## Safety Rules

- Do not alter user-visible behavior unless the task explicitly asks for it.
- Prefer additive changes and backward-compatible refactors.
- Run tests before and after significant changes when possible.
- Keep platform parity between Android and iOS.
