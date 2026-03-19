# Backend

This folder contains the BizDoctor AI server application.

## Chosen MVP Stack
- NestJS
- Fastify adapter
- TypeScript
- PostgreSQL
- Prisma
- Swagger

## Run

From the workspace root, you can start the full local stack:

```bash
npm run dev:start
```

That command starts:
- local PostgreSQL on `localhost:5432`
- backend on `http://localhost:4000`
- Swagger on `http://localhost:4000/docs`

Backend-only workflow:

```bash
cd backend
npm run prisma:generate
npm run start:dev
```

## Environment

Copy the example file when setting up locally:

```bash
cp .env.example .env
```

Optional OpenAI integration variables:
- `OPENAI_API_KEY`
- `OPENAI_BASE_URL`
- `OPENAI_STRUCTURING_MODEL`
- `OPENAI_REPORT_MODEL`

If `OPENAI_API_KEY` is not set, the backend will keep using the existing rule-based fallback behavior.

## Current Structure

```text
backend/
  prisma/
    schema.prisma
  src/
    modules/
      actions/
      auth/
      businesses/
      checkins/
      diagnosis/
      openai/
      reports/
    app.module.ts
    main.ts
```
