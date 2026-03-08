# Online Code Compiler (MERN + BullMQ + ElasticSearch)

Production-oriented LeetCode-lite platform with secure Docker sandbox execution, JWT auth, Redis queues, and ElasticSearch problem search.

## Monorepo Structure

- `client/` React + Vite + Tailwind + Monaco
- `server/` Express API + MongoDB + JWT + ElasticSearch sync + BullMQ enqueue
- `worker/` BullMQ consumers + secure Docker execution
- `docker/runner/` language-specific runner images (node/python/cpp)
- `docker-compose.yml`

## Features

- JWT auth (short access token + refresh token cookie)
- Role-based admin problem CRUD
- Full-text problem search + suggestions with ElasticSearch
- Async run and submit pipelines with Redis + BullMQ
- Sandboxed execution for JS/Python/C++ in isolated Docker containers:
  - `--network=none`
  - memory/CPU limits
  - per-job temp filesystem
  - runtime timeout
- Submissions history and verdict tracking
- Real-time run/submission status updates via Socket.IO

## Prerequisites

- Docker + Docker Compose
- Optional local Node 20+ (for running scripts outside containers)

## Environment Files

Copy if needed:

- `server/.env.example`
- `worker/.env.example`
- `client/.env.example`

`docker-compose.yml` already wires sane defaults for local development.

## Local Run (End-to-End)

```bash
docker compose up --build
```

Open:

- Frontend: `http://localhost:5173`
- API: `http://localhost:5000`
- Health: `http://localhost:5000/health`
- ElasticSearch: `http://localhost:9200`

## Seed and Reindex

After services are up:

```bash
docker compose exec server npm run seed
docker compose exec server npm run reindex
```

Default admin credentials from seed:

- Email: `admin@example.com`
- Password: `Admin@123`

## API Routes

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Problems
- `GET /api/problems?page=&limit=&difficulty=&tag=`
- `GET /api/problems/:id`
- `POST /api/problems` (ADMIN)
- `PUT /api/problems/:id` (ADMIN)
- `DELETE /api/problems/:id` (ADMIN)

### Search
- `GET /api/search/problems?q=&difficulty=&tags=tag1,tag2&page=&limit=`
- `GET /api/search/suggest?prefix=`

### Runs
- `POST /api/run` body `{ language, code, stdin }`
- `GET /api/run/:runId`

### Submissions
- `POST /api/submit/:problemId` body `{ language, code }`
- `GET /api/submissions/me?page=&limit=`
- `GET /api/submissions/:id`

## Testing

Run backend tests:

```bash
npm --prefix server install
npm --prefix server test
```

Covers:

- register/login/refresh flow
- admin/non-admin problem CRUD permissions

## Deployment Notes

- Frontend: Vercel
- API + Worker: Render/Railway (two services)
- MongoDB: Atlas
- Redis: Upstash/Redis Cloud
- ElasticSearch: Elastic Cloud/Bonsai

Set equivalent env vars from `.env.example` in each platform.

## Helpful Commands

From root:

```bash
npm run install:all
npm run test
npm run seed
npm run reindex
```

## Run Without Docker (Dev Mode)

This mode is for local development only. It removes container sandboxing.

Requirements:
- Node.js 20+
- MongoDB running
- Redis running
- ElasticSearch running
- Python installed (`python` in PATH)
- C++ compiler installed (`g++` in PATH, e.g. MSYS2/MinGW)

1. Install dependencies:
```bash
npm --prefix server install
npm --prefix worker install
npm --prefix client install
```

2. Create env files:
```bash
cp server/.env.example server/.env
cp worker/.env.example worker/.env
cp client/.env.example client/.env
```

3. In `worker/.env`, set:
```env
EXECUTOR_MODE=local
```

4. Start services in separate terminals:
```bash
npm --prefix server run dev
npm --prefix worker run dev
npm --prefix client run dev
```

5. Seed and reindex:
```bash
npm --prefix server run seed
npm --prefix server run reindex
```
