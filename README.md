# CineTrack

CineTrack is a full-stack personal film and television tracker built with a React, TypeScript, Vite, and Tailwind CSS frontend and a Django REST Framework + PostgreSQL backend.

## Features

- **Authentication & Accounts**: Registration, username/email login, HttpOnly cookie JWT rotation with refresh-token blacklisting, CSRF protection, profile updates, and password changes.
- **TMDB Catalogue**: Discovery shelves, debounced search, movie and TV detail pages, cast/crew credits, trailer embeds, and PostgreSQL-backed response caching.
- **Personal Library & Watch Diary**: Track movies and TV shows (`WANT_TO_WATCH`, `WATCHING`, `WATCHED`, `ON_HOLD`, `DROPPED`) and log dated watch entries including rewatches.
- **Ratings, Reviews & Collections**: Personal 1–10 ratings, written reviews, and private user-owned collections.
- **Personal Dashboard (`/dashboard`)**: Movies/TV watched counts (without double-counting), total watch entries with rewatches, total movie watch time from recorded runtimes, average personal rating, currently watching / want-to-watch counts, monthly viewing activity, top genres, and recently watched titles.
- **Admin Dashboard (`/admin`)**: Platform overview (users, catalogue counts, library entries, reviews, recent registrations), user search/inspection/role and suspension management (with self-demotion and self-suspension protections), and local catalogue metadata inspection and correction (`/admin/catalogue`).

## Requirements

- Node.js 20+ and npm
- Python 3.11+
- Docker Desktop with Docker Compose (or local PostgreSQL 16+)

## Local Development Setup

1. Copy `.env.example` to `.env` in the repository root and replace the placeholder values (`DJANGO_SECRET_KEY`, `POSTGRES_PASSWORD`, `TMDB_API_KEY`).
2. Start PostgreSQL:

   ```powershell
   docker compose up -d db
   ```

3. Create and activate a Python virtual environment from the repository root:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

   On macOS or Linux: `python3 -m venv .venv && source .venv/bin/activate`.

4. Install backend dependencies and run migrations:

   ```powershell
   python -m pip install -r backend/requirements.txt
   python backend/manage.py migrate
   ```

5. Start the backend API:

   ```powershell
   python backend/manage.py runserver
   ```

6. Copy `frontend/.env.example` to `frontend/.env.local`, install dependencies, and start Vite:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

Open `http://localhost:5173`.

## Environment Variables

### Backend (`.env` or host environment)

| Variable | Description | Example / Default |
| --- | --- | --- |
| `DJANGO_SETTINGS_MODULE` | Settings module (`config.dev_settings` for dev, `config.prod_settings` for production) | `config.dev_settings` |
| `DJANGO_SECRET_KEY` | Cryptographic secret key (required in production) | — |
| `DJANGO_DEBUG` | Enable debug mode (`false` in production) | `true` (dev) / `false` (prod) |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated hostnames (explicit hosts required in production) | `localhost,127.0.0.1` |
| `POSTGRES_DB` | PostgreSQL database name | `cinetrack` |
| `POSTGRES_USER` | PostgreSQL user | `cinetrack` |
| `POSTGRES_PASSWORD` | PostgreSQL password (required in production) | — |
| `POSTGRES_HOST` | PostgreSQL host | `localhost` |
| `POSTGRES_PORT` | PostgreSQL port | `5432` |
| `POSTGRES_SSLMODE` | Optional PostgreSQL SSL mode (e.g. `require` in production) | — |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `CSRF_TRUSTED_ORIGINS` | Comma-separated trusted CSRF origins (defaults to `CORS_ALLOWED_ORIGINS`) | `http://localhost:5173` |
| `JWT_ACCESS_TOKEN_MINUTES` | Access token lifetime in minutes | `10` |
| `JWT_REFRESH_TOKEN_DAYS` | Refresh token lifetime in days | `7` |
| `TMDB_API_KEY` | TMDB API v3 key (backend-only; never expose in frontend) | — |
| `TMDB_API_TIMEOUT` | TMDB HTTP timeout in seconds | `5` |
| `TMDB_LIST_CACHE_SECONDS` | Cache TTL for TMDB lists | `300` |
| `TMDB_SEARCH_CACHE_SECONDS` | Cache TTL for TMDB searches | `120` |
| `TMDB_DETAIL_CACHE_SECONDS` | Cache TTL for TMDB title details | `86400` |
| `TMDB_CREDITS_CACHE_SECONDS` | Cache TTL for TMDB credits/videos | `21600` |
| `DJANGO_SECURE_SSL_REDIRECT` | Redirect HTTP to HTTPS in `prod_settings` | `true` |
| `DJANGO_SECURE_HSTS_SECONDS` | HSTS max-age in seconds in `prod_settings` | `31536000` |

### Frontend (`frontend/.env.local` or build environment)

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL for the backend API (no secrets) | `http://localhost:8000/api/v1` |

## Production Deployment Preparation

1. Set `DJANGO_SETTINGS_MODULE=config.prod_settings` and supply all required environment variables (`DJANGO_SECRET_KEY`, explicit `DJANGO_ALLOWED_HOSTS`, `POSTGRES_*`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `TMDB_API_KEY`) over HTTPS. `config.prod_settings` enforces `DEBUG = False`, `Secure` HttpOnly cookies, HSTS, SSL redirect, and non-placeholder credentials.
2. Apply migrations and collect static files:

   ```bash
   python backend/manage.py migrate --noinput
   python backend/manage.py collectstatic --noinput
   python backend/manage.py check --deploy
   ```

3. Serve the Django WSGI application (`config.wsgi:application`) from `backend/` using a production WSGI server (such as Gunicorn) behind a TLS-terminating reverse proxy that also serves `backend/staticfiles/` at `/static/`.
4. Build the frontend bundle with `VITE_API_BASE_URL` pointing to the HTTPS API origin:

   ```bash
   cd frontend
   npm ci
   npm run build
   ```

   Serve `frontend/dist/` from your static host or reverse proxy with SPA fallback to `index.html`.

## Verification Commands

```powershell
python backend/manage.py check
python backend/manage.py makemigrations --check --dry-run
python -m pytest -c backend/pytest.ini
cd frontend
npm run build
npm run test:e2e
```

## TMDB Notice

CineTrack displays the official TMDB logo and notice: "This product uses the TMDB API but is not endorsed or certified by TMDB." TMDB data and images remain subject to the TMDB API terms of use.
