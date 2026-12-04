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
├── backend/                # Express API
│   ├── database/            # PostgreSQL schema and migrations
│   └── src/                 # API, JWT auth, and private upload routes
├── android/                 # React Native CLI Android application (when added)
├── docs/                   # Architecture and setup guides
└── neon.ts                  # Neon services and private uploads bucket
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
2. From the repository root, copy `.env.example` to `.env.local` and set the Neon database, S3, and JWT values. The backend also supports `backend/.env`.
3. Run `npm install --prefix backend`.
4. Run `npm run db:migrate --prefix backend` to apply the idempotent schema migration.
5. Run `npm start --prefix backend`.

The backend loads the root `.env.local` independent of whether it is launched from the repository root or `backend/`. Run `npm run build`, `npm test`, `npm run db:check`, and `npm run healthcheck` from either folder. The health endpoint is `GET /api/health`.

Uploads use the private Neon `uploads` bucket. Authenticated users can upload JPEG, PNG, and WebP images up to 5 MiB at `POST /api/uploads` (multipart field `file`), inspect their own file at `GET /api/uploads/:id/metadata`, and download it at `GET /api/uploads/:id`. Audio uploads are not accepted; only music with verified usage rights may be stored through a separately authorized workflow. The S3 credentials remain server-side.

Never commit real credentials, API keys, database passwords, or production secrets.
