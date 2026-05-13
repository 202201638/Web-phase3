# ClipSphere Phase 4 — Docker deployment

## One-command startup

From the repository root:

```bash
docker compose up --build
```

- **HTTP UI**: [http://localhost](http://localhost) (or [http://clipsphere.local](http://clipsphere.local) after hosts setup)
- **HTTPS UI**: [https://localhost](https://localhost) or [https://clipsphere.local](https://clipsphere.local) — uses a **self-signed** certificate generated inside the `gateway` image (your browser will warn until you trust it; see below)

Only the **Nginx gateway** publishes host ports **80** and **443**. All other services stay on the internal Docker network.

## Architecture (summary)

```mermaid
flowchart LR
  Browser -->|80 / 443| Nginx
  Nginx -->|"/"| Next[Next.js frontend]
  Nginx -->|"/api/*"| API[Express API]
  Nginx -->|"/uploads/*"| API
  Nginx -->|"/socket.io/*"| API
  Nginx -->|"/storage/*"| MinIO
  API --> Mongo[(MongoDB)]
  API --> Redis[(Redis)]
  API --> MinIO
  Worker[Worker same API image] --> Mongo
  Worker --> Redis
  Worker --> MinIO
```

| Service (compose) | Role |
| --- | --- |
| `gateway` | Nginx TLS + routing + long-cache hints for `/_next/static` |
| `frontend` | Next.js (standalone Node server) |
| `api` | Express + Socket.io + REST |
| `worker` | BullMQ workers (`video-probe`, `email`) — same image, `CMD node worker.js` |
| `mongo` | Primary database |
| `redis` | BullMQ + trending feed cache |
| `minio` | S3-compatible object storage |

## Environment variables

Compose sets sensible defaults. Override from your shell or a `.env` file in the project root (Compose auto-loads it). Important keys:

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Set in compose to `mongodb://mongo:27017/clipsphere` |
| `REDIS_URL` | `redis://redis:6379` inside the stack |
| `MINIO_*` | Point API/worker at the `minio` service |
| `JWT_SECRET` | **Change** for anything beyond local dev |
| `FRONTEND_URL` / `ALLOWED_ORIGINS` | CORS + Socket.io + CSP alignment (`http://localhost`, `http://clipsphere.local`, …) |
| `STRIPE_*` | Optional; pass through `${STRIPE_SECRET_KEY}` etc. from host |
| `TRENDING_CACHE_TTL_SEC` | Trending list cache TTL (default `90`); generation counter invalidates on mutations |

See `.env.example` for the full local-dev template.

## `clipsphere.local` (optional)

Add to your hosts file:

```text
127.0.0.1 clipsphere.local
```

Then open `https://clipsphere.local` (TLS matches the generated cert CN/SAN).

## Trusting self-signed HTTPS (local grading)

- **Chrome / Edge**: advanced → proceed, or import `/etc/nginx/certs/server.crt` from the running `gateway` container into “Trusted Root Certification Authorities”.
- **Firefox**: Settings → Privacy & Security → View Certificates → Authorities → Import.
- **If TLS blocks you**: use **HTTP** on port 80 — the same routes work without TLS.

## Health checks

Nginx routes **`/health`** directly to Express (not via Next.js):

```bash
curl -s http://localhost/health
curl -s http://localhost/api/v1/videos/feed/trending
```

## Manual follow-ups

1. **Seed data** (optional): `docker compose exec api node scripts/seed.js`
2. **MinIO bucket name**: Nginx `/storage/` rewrite uses `clipsphere-videos`. If you change `MINIO_BUCKET_NAME`, update `nginx/nginx.conf` to match and rebuild `gateway`.
3. **Stripe webhooks**: Stripe must reach your API; for local Docker use Stripe CLI or a tunnel (not automated here).
