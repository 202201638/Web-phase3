# Phase 4 — Containerized deployment (SWAPD352 / ClipSphere)

This phase adds an **isolated Docker stack**, an **Nginx gateway** (only published ports **80** and **443**), **Redis** for **BullMQ** background jobs and **trending feed caching**, and **MinIO** persistence behind `/storage`.

## What we changed (high level)

- **docker-compose.yml**: `mongo`, `redis`, `minio`, `api`, `worker`, `frontend`, `gateway` on a private bridge network; named volumes for MongoDB, MinIO, Redis AOF, and uploaded videos.
- **Multi-stage Dockerfiles**: root `Dockerfile` (API + worker image with FFmpeg), `frontend/Dockerfile` (Next **standalone** bundle).
- **Nginx**: TLS (self-signed, generated at image build), `/` → Next, `/api` + `/uploads` + `/socket.io` + `/health` → Express, `/storage` → MinIO path-style bucket, `/_next/static` with long cache hints.
- **Redis trending cache**: read-through cache on `GET /api/v1/videos/feed/trending` with TTL (`TRENDING_CACHE_TTL_SEC`, default 90s) plus **generation counter** invalidation on video/review mutations and after async video probe updates.
- **BullMQ**: `video-probe` jobs (FFprobe duration + thumbnail) after upload; `email` jobs (nodemailer when SMTP env is set, otherwise logged).

## Reflection (short)

Running everything behind a single gateway simplified **CORS**, **Socket.io**, and **media URLs**: the browser talks to one origin, while containers use stable internal DNS names (`mongo`, `redis`, `minio`). Trade-offs: **TLS trust** is manual for self-signed certs, and **Nginx + MinIO path alignment** must stay in sync with `MINIO_BUCKET_NAME`. For production we would use a real CA, secrets management, and likely drop in-container cert generation in favor of mounted certificates.

## References

- Operational steps: [DEPLOYMENT.md](../DEPLOYMENT.md) in the repo root.
