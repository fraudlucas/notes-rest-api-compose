# [Docker Course](https://www.udemy.com/course/complete-docker-kubernetes/) - Notes & Notebooks Docker Compose Lab

> **Study only:** this project exists purely to explore Docker Compose features and should not be used in production. It was made following the course 

## Overview
This repository hosts two small Express + MongoDB services ("notebooks" and "notes") that communicate through a reverse proxy. The focus is on demonstrating Compose capabilities such as multi-file setups, service-specific development workflows, isolated databases, and cross-service networking.

```
client ↔ reverse-proxy (NGINX) ↔ /api/notebooks → notebooks-backend → notebooks-db
                                       ↘ /api/notes → notes-backend → notes-db ↔ notebooks API (via proxy)
```

## Docker Compose Highlights
- **Multi-file projects:** root `compose.yaml` keeps each backend's Compose file in its own folder via the `include` directive, mirroring a mono-repo layout.
- **Environment-specific overrides:** `compose.override.yaml` extends the base stack, wiring both APIs to the shared `notes-app-net` and injecting `NOTEBOOKS_API_URL` only where it is needed.
- **Hot-reload friendly:** the service Compose files enable `develop.watch` so code changes in `src/` sync into the running container without rebuilding.
- **Separated networks:** each backend talks to its dedicated MongoDB instance through a private network while the override file bridges them for cross-service calls.
- **Persistent data:** Mongo containers mount named volumes to keep data between restarts and seed users through `docker-entrypoint-initdb.d` scripts.
- **Multi-stage Dockerfiles:** Node images expose a `development` target used by Compose plus lean `distroless` production stages for future deployment experiments.

## Services
### notebooks-backend
- Port mapping: `3000 -> 80`
- REST CRUD for notebooks (name + description) stored in MongoDB.
- Key endpoints: `POST /api/notebooks`, `GET /api/notebooks`, `GET/PUT/DELETE /api/notebooks/:id`.

### notes-backend
- Port mapping: `3001 -> 80`
- CRUD for notes (title, content, optional `notebookId`). Uses Axios to validate notebook IDs through the reverse proxy URL exposed via `NOTEBOOKS_API_URL`.

### reverse-proxy
- Runs NGINX (image `nginx:1.27.0`) on host port `5000`.
- Routes `/api/notebooks` to `notebooks-backend` and `/api/notes` to `notes-backend`, enabling a single entry point for clients.

## Prerequisites
- Docker Engine and Docker Compose Plugin v2.22+ (required for `compose.yaml` `include` and `develop.watch`).
- Node/npm are **not** required locally unless you plan to run the services outside containers.

## Configuration
Create one `.env` file per backend folder (values shown only for guidance, choose your own credentials):

`notebooks-backend/.env`
```env
NOTEBOOKS_DB_USER=notebooks_user
NOTEBOOKS_DB_PASSWORD=supersecret
NOTEBOOKS_DB_NAME=notebooks
```

`notes-backend/.env`
```env
NOTES_DB_USER=notes_user
NOTES_DB_PASSWORD=anothersecret
NOTES_DB_NAME=notes
```

The Mongo init scripts in `db-config/mongo-init.js` read these variables and provision users automatically at container start.

## Running the stack
1. From the repo root, build and start everything:
   ```bash
   docker compose -f compose.yaml -f compose.override.yaml up --build
   ```
2. Once the containers are healthy you can reach the APIs via the proxy:
   - Notebooks: `http://localhost:5000/api/notebooks`
   - Notes: `http://localhost:5000/api/notes`
3. For live code edits, keep Compose running and use `docker compose watch` (requires Compose Watch support) to sync `src/` changes into the dev containers.
4. Stop everything with `docker compose down` (add `-v` if you also want to remove Mongo volumes).

## API Quickstart
Create a notebook and attach a note to it through the proxy:

```bash
# 1) Create a notebook
curl -X POST http://localhost:5000/api/notebooks \
  -H 'Content-Type: application/json' \
  -d '{"name": "Docker Lab", "description": "Playground"}'

# 2) Create a note referencing the notebook ID from the previous response
curl -X POST http://localhost:5000/api/notes \
  -H 'Content-Type: application/json' \
  -d '{"title": "Hot reload", "content": "Test compose develop.watch", "notebookId": "<NOTEBOOK_ID>"}'
```

Both services also expose their development ports (3000 and 3001) if you prefer to bypass the proxy while debugging.

## Troubleshooting
- Ensure the `.env` files exist before running `docker compose up`; Mongo will fail to create users otherwise.
- If `notes-backend` logs show `Notebook not found`, confirm that `NOTES_BACKEND` can reach the proxy via `NOTEBOOKS_API_URL=http://reverse-proxy/api/notebooks` (set in `compose.override.yaml`).
- For schema changes, restart the affected backend to reload the Mongoose models.

Happy experimenting with Docker Compose! Remember, this repository is intended strictly for learning and exploring Compose features.
