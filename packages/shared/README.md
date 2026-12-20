# Kid T Shared Contracts and Packages

**Status:** Planned shared package. This folder currently contains documentation only.

## Purpose
Host versioned API contracts, generated client types, validation schemas and reusable utilities where appropriate.

## Rules
- OpenAPI is the source contract for backend/client integration.
- Generate or maintain Dart and TypeScript clients from the approved contract; do not make Flutter depend on TypeScript source.
- Keep domain rules in the backend, not duplicated in client packages.
- Add tests and versioning for shared contracts.
- Avoid creating abstractions before at least two real consumers need them.
