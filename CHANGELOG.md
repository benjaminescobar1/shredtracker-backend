
# Changelog

## [Unreleased]

### Added
- Unique, case-insensitive usernames.
- Username or email authentication.
- Database migration 001 for existing user accounts.
- Protected account update endpoint (PATCH /api/users/me).
- Username and account information validation.

### Changed
- Registration now requires a unique username.
- Session responses include authenticated account information.
- Login regenerates the session ID after authentication.
- Database schema supports nullable usernames for existing accounts.

### Security
- Enforced unique usernames at the database level.
- Protected account updates using authenticated session IDs.
- Prevented account updates from modifying user IDs,
  email addresses, or passwords.
- Used parameterized SQL queries for account operations.

### Verified
- Username authentication: 12/12 backend tests passed.
- Account updates: 12/12 backend tests passed.
- Existing email authentication remains functional.
- Local workout, workout set, and weight entry counts preserved.

### Deployment Notes
- Apply migration 001 before deploying the updated backend.
- Coordinate backend and frontend deployment.
- Back up the production database before migration.
- Do not execute schema.sql against the existing production database.
