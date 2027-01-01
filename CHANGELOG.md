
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

### Added
- Protected password change endpoint (PATCH /api/users/me/password).
- Current password verification.
- New password validation and confirmation.

### Security
- Password hashing using bcrypt with 12 salt rounds.
- Prevention of current password reuse.
- Transaction-based password updates and session invalidation.
- Conditional password updates to prevent concurrent overwrites.
- Automatic logout following successful password changes.
- Preservation of other users' active sessions.

### Verified
- Change Password API: 17/17 tests passed.
- Original password rejected after successful password change.
- New password authentication verified.
- Multiple existing user sessions invalidated.
- Unrelated user sessions remained active.

### Pending Security Improvements
- Authentication and password change rate limiting.
- Protection against concurrent session recreation.
