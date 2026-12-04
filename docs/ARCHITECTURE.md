# K-Play Architecture

## Services

- Mobile app: React Native CLI for Android.
- API: Express backend; all privileged operations go through the API.
- Database: PostgreSQL for accounts, roles, catalog metadata, playlists, and playback history.
- Admin: Next.js dashboard protected by server-side authorization.
- Storage: object storage for administrator-uploaded audio only when the uploader has the required rights.

## Initial backend foundation

The API exposes `GET /api/health` with a database connectivity check, `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, and a protected `GET /api/admin/check`. PostgreSQL's initial schema is in `backend/database/001_initial_schema.sql`, covering users and roles, artists, albums, tracks, playlists, favorites, and listening history. Registration creates ordinary `user` accounts only; clients cannot choose privileged roles.

From the backend directory, configure the environment and run:

```bash
npm install
npm run db:migrate
npm start
```

Authentication uses bcrypt password hashes and 15-minute JWT access tokens. The API requires a JWT secret of at least 32 bytes. Authentication endpoints are rate-limited.

## Super Admin bootstrap

The first Super Admin is provisioned with the one-time script `npm run admin:bootstrap`. Configure `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, and `DATABASE_URL` as private server environment variables before running it. The bootstrap script hashes the password and refuses to change an existing account's role or password. Use a unique password of at least 14 characters. Never commit a real `.env` file or secrets to GitHub.

The Super Admin email selected for the project must be entered only in the private deployment environment, not in source files. Do not expose a public endpoint that lets anyone assign themselves the Super Admin role.

## Music playback and licensing

Third-party full-track playback requires a provider agreement and an official API/SDK that permits the intended use. Catalog search results, artwork, metadata, and preview clips are not proof of full streaming rights. K-Play's own audio library must contain only files that K-Play is authorized to distribute.

## Security baseline

- Hash passwords with bcrypt.
- Use short-lived access tokens and protected refresh-token handling.
- Enforce roles on the server, not only in the admin UI.
- Validate request bodies and rate-limit authentication endpoints.
- Keep secrets in deployment environment variables.
- Use HTTPS in production.
