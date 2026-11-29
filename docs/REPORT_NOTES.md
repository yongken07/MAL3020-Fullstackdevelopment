# Report Notes

This file maps the seven required areas of CampusChat to the implementation. File paths are relative to the repository root.

## 1. Frontend, backend, and database

- **Frontend:** `frontend/src/App.js`, `frontend/src/StudentArea.js`, `frontend/src/AdminArea.js`, and `frontend/src/ChatRoom.js` provide the React interface for students, moderators, and administrators.
- **Backend:** `backend/server.js` starts the Express API and Socket.IO server. Route files in `backend/routes/` implement authentication, users, rooms, messages, logs, and the administration report.
- **Database:** Mongoose models in `backend/models/` represent users, rooms, messages, and moderation logs in MongoDB. The backend connects using the `MONGO_URI` environment variable.

## 2. Docker and containers

- `backend/Dockerfile` builds a small Node 22 Alpine backend image that runs `npm start` with production dependencies.
- `frontend/Dockerfile` uses a Node 22 build stage and an nginx Alpine runtime stage. `frontend/nginx.conf` serves React Router routes through `index.html`.
- `docker-compose.yml` defines MongoDB with the named `mongo_data` volume, plus backend and frontend services. It provides the backend with the Mongo service address and frontend origin.
- Docker images are built and run on **GitHub Actions**, not on the development PC. The CI workflow builds the compose stack, starts it, checks the backend health endpoint and frontend response, then stops the stack.

## 3. Software testing

- `backend/tests/auth.middleware.test.js` contains focused unit tests for JWT authentication and role checks.
- `backend/tests/api.test.js` uses Supertest with an in-memory MongoDB instance to test authentication, authorization, rooms, messages, moderation, and the admin report API.
- `backend/tests/moderationReport.worker.test.js` tests the moderation-statistics calculation used by the worker thread.
- `docs/TEST_LIST.md` records all **38 passing backend tests**, their purpose, and manual frontend test cases.

## 4. AJAX and real-time communication

- `frontend/src/api.js` creates the Axios client and adds the saved JWT to API requests.
- React pages call the REST API asynchronously for login, room management, messages, moderation, logs, and reports. For example, `frontend/src/AdminArea.js` uses `Promise.all` to load rooms and the moderation report concurrently.
- `frontend/src/socket.js` and `frontend/src/ChatRoom.js` use Socket.IO for live chat events and typing indicators.

## 5. CI/CD

- `.github/workflows/ci.yml` contains independent `backend-test` and `frontend-build` jobs using Node 22 and `npm install`.
- Its `docker` job builds and verifies the Docker Compose services after those jobs pass.
- Its `publish` job runs only for pushes to `main` and publishes backend and frontend images to GitHub Container Registry using `latest` and commit-SHA tags.

## 6. Persistence

- `backend/models/User.js`, `backend/models/Room.js`, `backend/models/Message.js`, and `backend/models/ModerationLog.js` define persistent MongoDB collections.
- The route handlers in `backend/routes/` create, read, update, and delete those documents. Moderation actions are retained in `ModerationLog` so they can be audited and reported.
- In containers, `docker-compose.yml` mounts the named `mongo_data` volume at MongoDB's data directory so the data survives container replacement.

## 7. Parallel processing

- `backend/routes/admin.js` provides the admin-only `GET /api/admin/reports/moderation` endpoint and reuses the existing `auth` and `requireRole('admin')` middleware.
- It uses `Promise.all` for independent moderation-log and count queries, then sends serializable log data to a worker thread.
- `backend/workers/moderationReport.worker.js` runs the report work away from the main server event loop. `backend/workers/moderationReport.js` calculates actions per moderator, room, and day.
- `frontend/src/AdminArea.js` displays the resulting report on the administrator's **Reports** page.

## Suggested screenshots for the report

1. Student login or registration page.
2. Student room browser and a chat room with messages, including a reply.
3. Administrator room-management page showing room creation.
4. Moderator action and the administrator moderation-log page.
5. Administrator **Reports** page showing totals by moderator, room, and day.
6. MongoDB Atlas (or MongoDB Compass) showing the `users`, `rooms`, `messages`, and `moderationlogs` collections.
7. Terminal output showing `npm test` with 38 passing tests.
8. GitHub Actions workflow run showing the backend-test, frontend-build, docker, and publish jobs as applicable.
9. GitHub Container Registry package page showing the backend and frontend images after a push to `main`.
