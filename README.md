# ShredTracker Backend

Benjamin Escobar | SWDV 691 Capstone | Maryville University

## Project Overview

ShredTracker is a full-stack fitness tracking application
that helps users record workouts, track strength progress,
and monitor weight-loss goals.

This repository contains the backend REST API, database
configuration, business logic, and production deployment.

## Live Application

- Application: https://shredtracker-b50aa3b3c1bb.herokuapp.com/
- API Health Check: https://shredtracker-b50aa3b3c1bb.herokuapp.com/api/health

## Technologies

- Node.js
- Express.js
- MySQL
- Express Session
- bcrypt
- Heroku
- JawsDB MySQL
- Git and GitHub

## Application Architecture

The backend follows a layered MVC-style architecture
that separates routing, controllers, business logic,
authentication middleware, and database access.

- Routes define REST API endpoints.
- Controllers process requests, validate inputs, and return responses.
- Services implement business logic and database operations.
- Middleware protects authenticated endpoints.
- MySQL stores relational application data.
- The WorkoutService class demonstrates object-oriented
  programming through encapsulation, reusable methods,
  and shared transaction management.

The React frontend communicates with the backend through
REST API requests rather than accessing the database directly.

## Implemented Features

- User registration, login, and logout
- Password hashing and persistent session management
- User-specific data access and authentication
- Workout creation, retrieval, editing, and deletion
- Exercise and workout set management
- Support for multiple exercises and sets per workout
- Quarter-pound workout weight validation
- Workout volume calculations
- Exercise-specific previous workout comparisons
- Overall workout volume comparisons
- Personal strength records
- First-session performance baselines
- Body-weight tracking
- Weight-loss goal management
- Automatic starting weight synchronization
- Protected starting weight records
- Weight-loss and weight-gain calculations
- Dashboard summaries and progress calculations
- Input validation and API error handling
- Database transaction management

## Business Logic

### Workout Volume

Workout volume is calculated by multiplying the weight
by the number of repetitions for each set and adding
the results together.

Volume = Sum of (Weight x Repetitions)

Volume is calculated for individual exercises and
the entire workout.

### Workout Comparisons

Individual exercise volume is compared with the most
recent earlier workout containing that same exercise.

Absolute Change = Current Volume - Previous Volume

Percentage Change = (Absolute Change / Previous Volume) x 100

Each exercise is compared independently, allowing
exercises within the same workout to reference different
previous sessions.

The overall workout comparison uses the most recent
earlier workout containing at least one matching exercise.

When no previous session exists, the current session
establishes a performance baseline.

Percentage change is not calculated when the previous
volume is zero.

### Personal Records

The application identifies the highest recorded weight
for each exercise.

A new personal record is achieved only when the current
highest weight exceeds all earlier recorded weights
for that exercise.

The first recorded session establishes a baseline.
Matching an existing record does not establish a new record.

Performance calculations reflect workout additions,
modifications, and deletions.

### Workout Weight Validation

Workout weights must be between 0 and 9999.75 pounds
and must use 0.25-pound increments.

Repetitions, exercise identifiers, and set numbers
must be positive integers.

Workout dates and notes are also validated before
database operations are performed.

### Weight-Loss Progress

Weight loss is calculated using the starting weight
and the current weight.

Weight Lost = Starting Weight - Current Weight

Weight Remaining = Max(0, Current Weight - Target Weight)

Goal Progress = (Weight Lost / Total Desired Weight Loss) x 100

Goal completion is limited to a range of 0% to 100%.

Starting weight records are automatically synchronized
with the saved weight-loss goal and protected from
direct modification or deletion.

## Database Design

The application uses a relational MySQL database.

The primary MVP tables are:

- User
- Exercise
- Workout
- WorkoutSet
- WeightEntry
- WeightGoal

Primary keys and foreign keys establish relationships
between users, workouts, exercises, workout sets,
weight readings, and weight-loss goals.

The database also includes tables intended for future
saved workout routine functionality.

Session data is stored in MySQL to support persistent
authentication.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/health | Check application and database health |
| POST | /api/users | Register a user |
| POST | /api/session | Log in |
| GET | /api/session | Check session status |
| DELETE | /api/session | Log out |
| GET | /api/exercises | Retrieve available exercises |
| GET | /api/workouts | Retrieve workout history |
| POST | /api/workouts | Create a workout |
| GET | /api/workouts/:id | Retrieve a workout |
| PUT | /api/workouts/:id | Update a workout |
| DELETE | /api/workouts/:id | Delete a workout |
| GET | /api/workouts/:id/volume | Calculate workout volume |
| GET | /api/workouts/:id/compare | Compare workout performance |
| GET | /api/workouts/:id/prs | Retrieve workout personal records |
| GET | /api/workouts/records | Retrieve exercise records |
| GET | /api/weights | Retrieve weight history |
| POST | /api/weights | Create a weight reading |
| GET | /api/weights/:id | Retrieve a weight reading |
| PUT | /api/weights/:id | Update a weight reading |
| DELETE | /api/weights/:id | Delete a weight reading |
| GET | /api/weights/goal | Retrieve weight-loss goal |
| PUT | /api/weights/goal | Create or update weight-loss goal |
| GET | /api/weights/progress | Retrieve goal progress |
| GET | /api/dashboard | Retrieve dashboard summaries |

## Security

- Password hashing using bcrypt
- Session-based authentication
- HTTP-only session cookies
- Secure session cookies in production
- Authentication middleware
- User-specific database queries
- Parameterized SQL queries
- Server-side input validation
- Environment-based credential management
- TLS-encrypted production database connections

Users are restricted from viewing, modifying, or deleting
workouts belonging to other accounts.

## Local Development

### Prerequisites

- Node.js 26.x
- npm
- MySQL Server
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/benjaminescobar1/shredtracker-backend.git
cd shredtracker-backend
npm install
```

Create a local MySQL database and initialize it using
the provided schema and seed SQL files.

Only import the schema into a new or empty database,
because it contains statements that can remove existing
tables and data.

Configure a local `.env` file with the database connection
settings, session secret, and frontend URL.

Do not commit database credentials or session secrets
to GitHub.

Start the backend:

```bash
npm start
```

The local API is available at:

http://localhost:3000

## Testing and Validation

Manual API and application testing was performed throughout
development.

The final local API validation included:

- Unauthenticated access rejection
- Successful authenticated login
- Invalid workout weight rejection
- Invalid workout identifier rejection
- Valid quarter-pound workout creation
- Authentication using a second user account
- Cross-user workout read protection
- Cross-user workout modification protection
- Cross-user workout deletion protection
- Successful workout deletion by the owner

All 10 final API validation test groups passed.

All 12 final local application regression checks also passed.

Final end-to-end production testing and manual mobile
verification were completed successfully, with no
confirmed functional failures.

Production restart testing also confirmed successful
database connectivity and authentication error handling.

## Production Deployment

The application is deployed on Heroku using a hosted
JawsDB MySQL database.

The Express server serves both the REST API and the
compiled React frontend, allowing the application to
operate under a single production URL.

Production database connections use TLS, and session
data is stored in MySQL.

## Design Documents

The design folder contains the database and service
layer design documents.

## Project Management

GitHub Issues and GitHub Projects were used to manage
development tasks, sprint planning, acceptance criteria,
and project progress.

Git was used for source control throughout development.

## Related Repository

Frontend:
https://github.com/benjaminescobar1/shredtracker-frontend

## Future Enhancements

- Saved workout routines
- Additional fitness analytics
- Light and dark theme selection
- Frontend bundle optimization
- Automated regression testing
