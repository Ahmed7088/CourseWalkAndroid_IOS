# react-native-security

Purpose: Reduce security risk in React Native code and release configuration.

## Use When

- Reviewing auth/session flows, API usage, storage, and permissions.
- Hardening app code before release.

## Security Priorities

1. Authentication and token handling.
2. Secure storage and sensitive data exposure.
3. Transport security and API request hygiene.
4. Least-privilege permission model.
5. Logging and PII handling.

## Guidelines

- Avoid storing sensitive secrets in plain source.
- Prefer short-lived tokens and server-side validation.
- Avoid logging user credentials, tokens, or sensitive payloads.
- Validate error messages do not leak internals.
- Restrict permissions to required runtime usage only.

## React Native-Specific Checks

- Audit `AsyncStorage` usage for sensitive values.
- Validate Android/iOS manifest/plist permission declarations.
- Check third-party SDK setup for secure defaults.

## Guardrails

- No functional behavior changes unless requested.
- Security refactors should be incremental and test-backed.

## Output Checklist

- Risks identified by severity.
- Concrete remediation steps with file references.
- Regression-sensitive areas listed for QA.
