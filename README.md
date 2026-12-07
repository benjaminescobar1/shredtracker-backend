# ShredTracker Backend

Benjamin Escobar | SWDV 691 Capstone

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

## Implemented Features

- User registration, login, and logout
- Password hashing and persistent session management
- User-specific data access and authentication
- Workout creation, retrieval, editing, and deletion
- Exercise and workout set management
- Workout volume calculations
- Previous workout comparisons
- Personal strength records
- Body-weight tracking
- Weight-loss goal management
- Automatic starting weight synchronization
- Protected starting weight records
- Weight-loss and weight-gain calculations
- Dashboard summaries and progress calculations
- Input validation and API error handling

## Business Logic

### Workout Volume

Workout volume is calculated by multiplying the weight
by the number of repetitions for each set and adding
the results together.

### Workout Comparisons

Workout volume is compared with previous sessions to
calculate absolute and percentage changes.

### Personal Records

The application identifies the highest recorded weight
for each exercise.

### Weight-Loss Progress

Weight loss is calculated using the starting weight
and the current weight.

Goal completion is calculated as the weight lost divided
by the total desired weight loss, multiplied by 100.

Starting weight records are automatically synchronized
with the saved weight-loss goal and protected from
direct modification or deletion.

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

## Related Repository

Frontend:
https://github.com/benjaminescobar1/shredtracker-frontend

## Future Enhancements

- Saved workout routines
- Additional fitness analytics
- Frontend bundle optimization

## Project Status

MVP implemented and successfully deployed to Heroku.
Final production testing and project documentation
are in progress.

## Author

Benjamin Escobar

Maryville University
