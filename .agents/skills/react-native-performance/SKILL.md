# react-native-performance

Purpose: Improve app responsiveness while preserving behavior.

## Use When

- Investigating slow render paths, startup lag, or list jank.
- Optimizing assets, bundle usage, and re-render frequency.

## Focus Areas

- Avoid unnecessary rerenders (`memo`, `useCallback`, `useMemo` where justified).
- Optimize list-heavy screens with `FlashList` and stable keys.
- Lazy-load heavy screens/modules where appropriate.
- Reduce expensive inline object/function recreation in render.

## React Native-Specific Checks

- Keep image/video usage efficient and compressed.
- Validate navigation transitions remain smooth.
- Check Android and iOS performance characteristics separately.

## Guardrails

- No UX/functionality change unless explicitly requested.
- Prefer measurable optimizations with before/after evidence when possible.

## Output Checklist

- Clear description of bottleneck and fix.
- No behavioral regressions introduced.
