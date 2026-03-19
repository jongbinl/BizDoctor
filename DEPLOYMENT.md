# Deployment

This repository is prepared for deployment on Render as a three-resource stack:

- `bizdoctor-frontend` web service
- `bizdoctor-backend` web service
- `bizdoctor-db` PostgreSQL database

The included [render.yaml](/Users/ijongbin/Desktop/BizDoctor/render.yaml) uses Render Blueprints so the stack can be created from the repo in one flow.

## What The Blueprint Does

- Deploys the NestJS backend from `backend/`
- Deploys the Next.js frontend from `frontend/`
- Creates a managed PostgreSQL instance
- Connects `DATABASE_URL` from Render Postgres to the backend
- Routes frontend `/api/*` requests to the backend over Render's private network
- Exposes a backend health check at `/healthz`

## Before First Deploy

Provide a value for:

- `OPENAI_API_KEY`

Review and update if needed:

- `CLIENT_ORIGIN`
  The blueprint defaults to `https://bizdoctor-frontend.onrender.com`. If you change the frontend service name or use a custom domain, update this value.

## Deploy Steps

1. Push the repo to GitHub.
2. In Render, create a new Blueprint and point it at this repository.
3. Review the generated resources from [render.yaml](/Users/ijongbin/Desktop/BizDoctor/render.yaml).
4. Enter the `OPENAI_API_KEY` secret during setup, or add it in the Render dashboard after creation.
5. Deploy the Blueprint.

## Notes

- Backend startup runs `prisma migrate deploy` before launching the server.
- Frontend rewrites use `INTERNAL_API_HOSTPORT` in production and default to `http://127.0.0.1:4000` locally.
- If you want custom domains, update `CLIENT_ORIGIN` in the backend service after the domains are assigned.
