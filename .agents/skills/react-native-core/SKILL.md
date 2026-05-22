# react-native-core

Purpose: Guide safe, production-grade React Native implementation without changing existing behavior unexpectedly.

## Use When

- Adding screens, components, navigation flows, redux logic, or API integrations.
- Refactoring TypeScript React Native code for maintainability.

## Principles

- Preserve existing functionality unless explicitly instructed otherwise.
- Keep TypeScript types strict and avoid `any` when practical.
- Keep UI and business logic separated.
- Reuse existing theme tokens (`app/theme`) and utils (`app/utils`).
- Ensure Android and iOS compatibility for any new feature.

## Workflow

1. Inspect related screen/component/slice/service files.
2. Implement smallest safe change.
3. Verify imports, types, and navigation params.
4. Validate no regressions in critical auth/course/profile flows.

## React Native Standards

- Use hooks and functional components.
- Avoid duplicate API logic across screens; centralize in services/slices.
- Handle loading, empty, and error states explicitly.
- Keep secrets/config out of source where feasible.

## Output Checklist

- No unintended behavior change.
- Type checks pass.
- Existing tests still pass (or explain why not run).
