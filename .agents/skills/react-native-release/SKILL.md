# react-native-release

Purpose: Standardize safe release preparation for Android and iOS without changing app behavior.

## Use When

- Preparing QA, staging, or production release builds.
- Verifying versioning, signing, and release readiness.

## Release Checklist

1. Confirm app version and build number are updated.
2. Verify environment configuration is correct for target release.
3. Run tests and lint checks before packaging.
4. Build Android release artifact and verify install/startup.
5. Build iOS release artifact and verify install/startup.
6. Validate crash-prone flows (auth, navigation, media, permissions).

## Android Focus

- Check `android/app/build.gradle` versioning and signing config.
- Validate Proguard/R8 settings if enabled.
- Ensure required permissions match app behavior.

## iOS Focus

- Check `Info.plist`, entitlements, and signing profile mapping.
- Validate privacy usage strings and capability requirements.

## Guardrails

- Do not introduce feature changes during release prep.
- Keep release-only fixes minimal and auditable.

## Output Checklist

- Release artifacts build successfully.
- Critical smoke checks pass.
- Any known release risks are documented.
