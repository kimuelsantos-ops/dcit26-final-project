# Taskify: Task & Habit Tracker

DCIT 26 Final Project &middot; BSIT 3-5 &middot; Cavite State University, Don Severino delas Alas Campus, Indang, Cavite

## Group Members

| Member | Milestone in charge |
|---|---|
| Johncel Solis | 1. Proposal, user needs, scope, wireframe, GitHub repository |
| Josh Badilla | 2. React components, core views, routing |
| Kimuel Santos | 3. Express API, Mongoose models, MongoDB connection, CRUD endpoints |
| Jann Kenneth Nolasco | 4. Frontend and API integration, responsive styling, testing |
| Maricris Quiambao | 5. Final fixes, documentation, deployment/demo, presentation |

## Problem and Users

Many students and young professionals track their daily tasks and habits across scattered notes, chat apps, and paper. It is easy to forget tasks, lose track of routines, and miss seeing overall progress.

**Taskify** is a simple, lightweight dashboard where you can organize tasks and habits, check them off, and see your progress for the day. It is built for students and young professionals who want an alternative to complex project-management tools.

## Objectives

1. Build a web app with full CRUD support for tasks and habits.
2. Organize items by category with status toggles (Pending, In Progress, Done).
3. Display a daily progress counter (completed vs. total).
4. Provide a clean, responsive dashboard on both desktop and mobile.
5. Store data in MongoDB using an Express REST API connected to a React frontend.

## Features

- Add, edit, and delete tasks and habits
- Color-coded categories (School, Work, Health, Personal, and custom ones) with a dedicated Category view (`/category/:id`)
- Check-off toggle for each item, with a daily Habit Log for habits
- Status dropdown for tasks (Pending, In Progress, Done)
- Progress counter showing "5 of 8 done" with a progress bar
- Search and filtering by category, type, and status
- Item detail page (`/tasks/:id`) and Categories management page
- Loading, empty, and error states, plus a not-found page
- Responsive layout with a mobile menu and 44px touch targets
- Account signup/login, profile editing, and sign out
- Private per-account data using server-side sessions

**Out of scope:** notifications or reminders, calendar integration, team sharing, native mobile app.

### How progress is calculated

- **Total** = all tasks and habits (in the current category view).
- **Completed** = tasks marked `done` + habits checked off today (from the Habit Log).

## Technology Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite, functional components, `useState`, `useEffect` |
| Routing | React Router v6 |
| Backend | Node.js + Express 4 (JSON middleware, CORS) |
| Database | MongoDB + Mongoose |
| Testing tools | Postman / Thunder Client / curl |

## Data Entities

| Collection | Fields |
|---|---|
| **Task** (main) | `owner` (ref User), `title`, `description`, `type` (task/habit), `category` (ref Category), `status` (pending/in-progress/done), `dueDate`, `createdAt`, `updatedAt` |
| **Category** | `owner` (ref User), `name` (unique per owner), `color` (hex), `createdAt` |
| **HabitLog** | `owner` (ref User), `task` (ref Task), `date`, `completed` (one log per habit per day) |
| **User** | `name`, `email` (unique), `passwordHash` |
| **Session** | hashed opaque session token, `user`, `expiresAt` |

## Project Structure

```
taskify/
├── client/                    # React frontend (Vite)
│   └── src/
│       ├── api/client.js      # fetch helpers for the Express API
│       ├── components/        # Navbar, ProgressBar, CategoryTabs, TaskCard, TaskFilters, TaskForm, Loading, EmptyState, ErrorMessage, ConfirmDialog
│       ├── pages/             # Dashboard, TaskDetail, AddTask, EditTask, Categories, NotFound
│       ├── utils/             # constants, date helpers
│       ├── App.jsx            # routes
│       └── styles.css         # responsive styles
├── server/                    # Express API
│   └── src/
│       ├── config/db.js       # MongoDB connection
│       ├── models/            # User, Session, Task, Category, HabitLog (Mongoose)
│       ├── controllers/       # task, category, habitLog, summary
│       ├── routes/            # REST and auth routes
│       ├── middleware/        # Authentication, 404, and error handler
│       ├── app.js             # Express app
│       ├── index.js           # server entry
│       └── seed.js            # sample data
├── docs/TESTING.md            # test checklist + curl commands
└── package.json               # root scripts
```

## Installation and Run Steps

**Requirements:** Node.js 18+ and MongoDB (local or Atlas).

```bash
# 1. Install dependencies (root, server, client)
npm run install:all

# 2. Set up environment variables
cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env

# 3. (Optional) Seed sample data (prints a generated demo email and password)
npm run seed

# 4. Run the server and client together
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:5000/api

Users can also create an account from `/signup`. Passwords are stored as scrypt hashes; the browser receives an HttpOnly session cookie. Existing MongoDB task/category records created before accounts have no owner and are deliberately not exposed to new accounts. To load fresh demo data, run the seed script again (it clears tasks, categories, and habit logs).

A Vite proxy forwards requests to `/api`, so no extra CORS setup is needed in development.

**Single deployment (production):**

```bash
npm run build                  # builds client/dist
NODE_ENV=production npm start  # Express serves client/dist and the API
```

## MongoDB Setup

**Local:** install MongoDB Community Server, start the service, and use `MONGODB_URI=mongodb://127.0.0.1:27017/taskify`.

**Atlas (cloud):** create a free cluster and database user, allow your IP in Network Access, and put the connection string in `server/.env`.

The database and collections are created automatically on the first save.

## Environment Variables

See `server/.env.example` and `client/.env.example`. **Do not commit the actual `.env` file.**

| Variable | File | Purpose |
|---|---|---|
| `PORT` | server/.env | API port (default 5000) |
| `MONGODB_URI` | server/.env | MongoDB connection string |
| `CLIENT_URL` | server/.env | Allowed origin for CORS |
| `NODE_ENV` | server/.env | `development` or `production` |
| `VITE_API_URL` | client/.env | Optional full API URL when deployed separately |

## API Capabilities

Base URL: `/api`. All responses are JSON; no stack traces or database credentials are exposed in errors.

**Tasks (main resource)**

| Method | Endpoint | Description | Status codes |
|---|---|---|---|
| GET | `/tasks` | List all; optional `?category=&type=&status=&search=&date=YYYY-MM-DD` | 200, 400 |
| GET | `/tasks/:id` | Get one; optional `?date=` | 200, 400, 404 |
| POST | `/tasks` | Create | 201, 400 |
| PUT / PATCH | `/tasks/:id` | Update | 200, 400, 404 |
| DELETE | `/tasks/:id` | Delete (including habit logs) | 200, 400, 404 |

**Categories**

| Method | Endpoint | Description | Status codes |
|---|---|---|---|
| GET | `/categories` | List all, includes `itemCount` | 200 |
| GET | `/categories/:id` | Get one | 200, 400, 404 |
| POST | `/categories` | Create | 201, 400 |
| PUT / PATCH | `/categories/:id` | Update | 200, 400, 404 |
| DELETE | `/categories/:id` | Delete (returns 400 if still in use) | 200, 400, 404 |

**Habit logs and summary**

| Method | Endpoint | Description | Status codes |
|---|---|---|---|
| GET | `/habit-logs?task=&date=` | List logs | 200, 400 |
| PUT | `/habit-logs` | Check/uncheck a habit for a day. Body: `{ task, date, completed }` | 200, 400, 404 |
| GET | `/summary?date=&category=` | Progress counter | 200, 400 |
| GET | `/health` | Health check | 200 |

Unexpected errors return 500 with a generic message only.

## Testing Notes

See [docs/TESTING.md](docs/TESTING.md) for the checklist, curl commands, and test evidence template.

Scope: UI workflow, every API operation (valid, invalid, missing, empty), persistence after restarting the server, and mobile viewport (375px).

## Screenshots

Add after running the app (place in `docs/screenshots/`):

- Dashboard (desktop and mobile)
- Add Task/Habit form
- Category view
- Task detail
- Postman/curl results

## Deployment / Demo Link

- Live demo: _[insert URL if deployed]_
- If no hosting is available, follow the Installation and Run Steps for a local demo.

## Maintenance Notes

- `client/` and `server/` are separate, each with its own `package.json`.
- New field on Task: update `server/src/models/Task.js`, `FIELDS` in `taskController.js`, and `TaskForm.jsx`.
- New resource: create a model, controller, and route, then mount it in `server/src/app.js`.
- Export a MongoDB backup before the demo.
- Use short feature branches, clear commit messages, and GitHub Issues/Project board so each member's contribution is visible.
