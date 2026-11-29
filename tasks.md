You are working on my university project "CampusChat".

PROJECT CONTEXT
- backend/: Node.js + Express 5 + Mongoose + Socket.IO, CommonJS, entry server.js, PORT=5000.
  Jest + Supertest + mongodb-memory-server tests (36 passing). A /api/health route already exists.
  Env vars: PORT, MONGO_URI (MongoDB Atlas in development), JWT_SECRET.
- frontend/: Create React App (react-scripts), React 19, Axios, socket.io-client.
  Uses REACT_APP_API_URL (fallback http://localhost:5000/api) and
  REACT_APP_SOCKET_URL (fallback http://localhost:5000). There are no frontend automated tests.
- .github/workflows/ci.yml currently runs backend tests with npm install and npm test.
- docs/TEST_LIST.md already exists.

MY LECTURER REQUIRES: (1) Frontend, Backend, DB (2) Docker & Containers (3) Software Testing
(4) AJAX (5) CI/CD (6) Persistence (7) Parallel Processing.

STRICT RULES
- My PC is weak. Do NOT install or run Docker, WSL, or global tools. Docker runs only on GitHub Actions.
- Do NOT read, modify, print, or commit backend/.env. Never put real secrets in any file.
- Do NOT commit or push. I will do that myself.
- Do NOT add frontend automated tests.
- Keep existing features working. Keep changes small and simple.
- Do the tasks in order and briefly summarize each one.

TASK 1 - Security check
- Confirm backend/.env is in .gitignore. Make sure backend/.env.example only has
  placeholder values (no real usernames or passwords).

TASK 2 - Docker
- backend/Dockerfile: node:22-alpine, production dependencies only, runs npm start.
- frontend/Dockerfile: multi-stage. Stage 1 builds with Node 22 (build args REACT_APP_API_URL
  and REACT_APP_SOCKET_URL). Stage 2 serves the build with nginx:alpine, with an nginx config
  that falls back to index.html for React Router routes.
- backend/.dockerignore and frontend/.dockerignore: exclude node_modules, build, .env, tests, logs.
- docker-compose.yml in the repo root: mongo (official image + named volume for persistent data),
  backend (MONGO_URI pointing to the mongo service, JWT_SECRET from environment with a harmless
  default for CI, port 5000, depends on mongo), frontend (port 3000 -> nginx 80).
- Make sure backend CORS and Socket.IO allow the frontend origin used in Docker.

TASK 3 - CI/CD workflow (rewrite .github/workflows/ci.yml)
- Use "npm install", NOT "npm ci" (the Windows lock file misses Linux-only packages).
- Use Node 22 and the latest major versions of actions/checkout and actions/setup-node.
- Job "backend-test": npm install, npm test (in backend).
- Job "frontend-build": runs in parallel with backend-test; npm install, npm run build (in frontend).
  CI=true makes CRA treat ESLint warnings as errors; fix warnings in code if the build fails.
- Job "docker": needs both jobs; docker compose build, docker compose up -d, wait until
  http://localhost:5000/api/health and http://localhost:3000 respond, print docker ps and
  container logs, then docker compose down.
- Job "publish" (CD): needs docker, only on push to main; log in to GitHub Container Registry
  with GITHUB_TOKEN (permissions: contents read, packages write); push backend and frontend
  images tagged latest and the commit SHA, named
  ghcr.io/yongken07/campuschat-backend and ghcr.io/yongken07/campuschat-frontend.

TASK 4 - Parallel Processing
- Add an admin-only endpoint (reuse existing auth and role middleware):
  GET /api/admin/reports/moderation. It loads moderation logs from MongoDB and computes simple
  statistics (actions per moderator, per room, per day) inside a Node.js worker_thread, so the
  main server stays free for chat traffic. Use Promise.all for independent database queries.
- Add Jest tests for this endpoint and for the worker calculation.
- In the frontend, use Promise.all where a page loads several independent things at once.
  Add a simple admin page showing the report using Axios.

TASK 5 - Docs
- Update docs/TEST_LIST.md with the new backend tests and the new total.
- Create docs/REPORT_NOTES.md mapping each of the 7 requirements to the files and features
  that satisfy it, in plain English. State that Docker images are built and run on GitHub
  Actions. List the screenshots I should take.

At the end, give me a short checklist of what changed.