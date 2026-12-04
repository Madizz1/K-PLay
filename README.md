# K-Play

K-Play is an Android music application with a secure backend and a web-based Super Admin dashboard.

## Planned stack

- **Android:** React Native CLI (no Expo)
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Admin dashboard:** Next.js
- **CI:** GitHub Actions

## Project structure

```
K-Play/
├── mobile/                 # React Native Android application
├── backend/                # Express API
├── admin/                  # Next.js Super Admin dashboard
├── database/               # PostgreSQL schema and migrations
├── docs/                   # Architecture and setup guides
└── .github/workflows/      # CI workflows
```

## Music rights

K-Play will stream third-party artists' music only through providers that explicitly authorize playback through their official API/SDK or licensing arrangements. Metadata and short previews do not automatically grant full-track streaming rights. Music uploaded by administrators must be owned or properly licensed.

## Development status

- [x] Repository initialized
- [x] Backend starter API
- [ ] PostgreSQL schema and migrations
- [ ] Authentication and role-based access
- [ ] React Native Android app
- [ ] Super Admin dashboard
- [ ] Licensed music provider integration
- [ ] Android release workflow

## Local backend setup

1. Install Node.js 20 or later.
2. Open a terminal in `backend/`.
3. Run `npm install`.
4. Copy `.env.example` to `.env` and configure values.
5. Run `npm run dev`.

The API health endpoint will be available at `/api/health`.

Never commit real credentials, API keys, database passwords, or production secrets.
