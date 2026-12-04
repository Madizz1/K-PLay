# K-Play Architecture

## Services

- Mobile app: React Native CLI for Android.
- API: Express backend; all privileged operations go through the API.
- Database: PostgreSQL for accounts, roles, catalog metadata, playlists, and playback history.
- Admin: Next.js dashboard protected by server-side authorization.
- Storage: object storage for administrator-uploaded audio only when the uploader has the required rights.

## Initial API boundary

The API currently exposes `GET /api/health`. Authentication, catalog, playback, and admin routes will be added in separate steps.

## Super Admin bootstrap

The first Super Admin must be provisioned through a one-time secure server-side bootstrap process using deployment environment secrets. Do not hardcode an admin password, JWT secret, or private key in source code. Do not expose a public endpoint that lets anyone assign themselves the Super Admin role.

## Music playback and licensing

Third-party full-track playback requires a provider agreement and an official API/SDK that permits the intended use. Catalog search results, artwork, metadata, and preview clips are not proof of full streaming rights. K-Play's own audio library must contain only files that K-Play is authorized to distribute.

## Security baseline

- Hash passwords with a modern password-hashing algorithm.
- Use short-lived access tokens and protected refresh-token handling.
- Enforce roles on the server, not only in the admin UI.
- Validate request bodies and rate-limit authentication endpoints.
- Keep secrets in deployment environment variables.
- Use HTTPS in production.
