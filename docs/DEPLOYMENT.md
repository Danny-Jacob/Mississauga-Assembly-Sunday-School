# Deployment and future persistence

Deploy the Vite build on Netlify. Run Express as a separate, single-instance Node service on Render or Railway. The browser can use a same-origin Netlify rewrite for API calls and HTTP-only staff session cookies.

## Configure the backend

Set hosting variables from `backend/.env.example`. Configure real credentials in the provider's secret manager.

| Variable | Use |
| --- | --- |
| NODE_ENV | Use production on the host. Enables Secure cookies and HTTPS origin validation |
| PORT, HOST | The service uses the provider's assigned port. Production defaults to binding 0.0.0.0 |
| FRONTEND_ORIGINS | Comma-separated, exact HTTPS frontend origins with no trailing slash. Include only the sites that should call the API |
| ADMIN_USERNAME, ADMIN_PASSWORD | Initial administrator recreated at startup |
| TEACHER_USERNAME, TEACHER_PASSWORD | Initial teacher recreated at startup |
| SESSION_HOURS | Absolute session lifetime. Defaults to 8 hours and can be configured up to 24 |
| COOKIE_SAME_SITE | lax by default for the same-origin rewrite. strict and none are supported. none requires production HTTPS |
| TRUST_PROXY_HOPS | Number of trusted reverse-proxy hops used for client IP and rate limiting. Default 0 locally. Verify the actual trusted path on the host |
| UPLOAD_DIR | Optional writable staging directory. Each process uses its own temporary subdirectory |
| SEED_SAMPLES | true for the demonstration catalog, false for an empty editorial site |

Choose distinct usernames. Passwords must be at least 12 characters and at most 72 UTF-8 bytes (bcrypt's input limit). The API hashes them with bcrypt at startup. Session IDs contain 32 random bytes. The server stores only a digest and the expiration. It checks current account state and revision on every protected request. A signing key is unnecessary with these opaque server sessions.

### Render

1. Import the repository as a Blueprint using `render.yaml`, or create a Node Web Service with the root directory `backend`.
2. Use Node 22.15 or later, build command `npm ci --omit=dev`, start command `npm start`, and health path `/api/health`.
3. Supply the origins and staff credentials. The blueprint starts with the sample catalog disabled.
4. Deploy the service and check its HTTPS health URL. Retain the service origin for the Netlify rewrite.

[Render’s Express deployment guide](https://render.com/docs/deploy-node-express-app)

### Railway

1. Create a service from this repository and set its root directory to `backend`. Use the Node builder.
2. Use Node 22.15 or later. Package installation uses the backend lockfile. The start command and health check are declared in `backend/railway.json`. If selecting a config path in Railway, use `/backend/railway.json`.
3. Add the backend variables and generate the service's HTTPS domain. Leave PORT under the platform's control.
4. Test `/api/health` and use the generated origin for Netlify.

[Railway’s Express deployment guide](https://railway.com/guides/express)

## Configure Netlify

Use the repository root as the base directory. `netlify.toml` installs the frontend's locked dependencies, runs its build and publishes `frontend/dist`. Only frontend assets enter the publish directory.

| Frontend/build variable | Use |
| --- | --- |
| VITE_API_URL | Browser-facing API base. Use /api for the Netlify proxy |
| API_PROXY_TARGET | The HTTPS origin of the Express service, without /api. The build emits an /api/* rewrite before the React Router fallback |
| VITE_SITE_URL | Canonical public frontend origin. Used in SEO tags, robots and sitemap. The build can fall back to Netlify's URL |
| PRERENDER_API_URL | Optional absolute API base including /api. The build reads only public catalog listings to add published detail URLs to the sitemap |
| DEV_API_ORIGIN | Local Vite proxy target. Defaults to http://127.0.0.1:4100 |

Configure the frontend origin and API target before building. Rebuild after changing a VITE variable or proxy target. Examples belong in their respective environment files. Every VITE-prefixed value is public browser configuration.

The build prerenders meaningful evergreen introductions for Home, Lessons, Challenges, Events, About, Prayer and Bible Q&A. The browser loads current editorial records and moderated answers from the API. Detail pages update metadata after a successful read. When the optional sitemap catalog is enabled, rebuild to refresh its published detail links. The local build uses a localhost canonical origin until a site domain is provided.

Use the same-origin proxy for deployments on different hosting domains. If the frontend calls a different origin directly, include its exact origin in CORS, include credentials, and configure cookies for the actual domain topology. Browsers may block third-party cookies across unrelated sites. Configure CMS uploads to suit the platform's proxy request-size limits, or use an appropriately configured same-site API origin for larger videos.

[Netlify’s Vite deployment guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

## Release verification

Open a deep link to a lesson and refresh it. Test a public challenge and submit a sample question. Verify that it appears publicly only after approval. Sign in under each staff role, upload a small image, publish its record and verify it as a visitor. A prayer submission should appear only in the administrator's private inbox. Check an inactive account and a logged-out session against a protected route.

## Temporary media and records

The file adapter stages media under a process-specific directory. A graceful shutdown cleans that directory. A crash can leave orphaned files for the host to expire. The in-memory upload index is lost on restart, so previously uploaded URLs stop resolving even on a persistent filesystem. Backups, multi-instance operation and delivery guarantees require durable storage.

The default repository retains submissions in process memory and resets on restart. Name and email are optional for prayer. Anonymous submissions discard both. The public site does not register children, store learner profiles or record challenge attempts. HTTP throttling uses short-lived in-memory counters. Visitor submissions have a short duplicate-suppression window. Keep provider log access restricted to the church's authorized operators.

## Migrate to MongoDB Atlas and object storage

1. Implement the asynchronous repository contract from `backend/src/repositories/memory.js` for every collection. Preserve string public IDs, timestamps and revision checks. Use an atomic update predicate on ID and revision and handle unique-key conflicts.
2. Add collection schemas and indexes for editorial status/date, question status/category, lesson associations and unique normalized usernames. Use TTL expiry for sessions and temporary idempotency records. Preserve the last-administrator and publication relationship checks with transactions or equivalent concurrency control when running multiple instances.
3. Inject the repository set into `createApp(config, { repositories, storage })`. Replace or adapt the temporary account bootstrap in `services/auth.js` to load persistent account hashes. Seed the first administrator once through a controlled deployment process.
4. Replace TemporaryFileStorage with an object-store adapter implementing `put`, `open` with optional byte ranges, `remove`, and optional `close`. Keep storage objects private. The API decides whether the requesting staff member or visitor may read a file. An implementation can issue short-lived signed delivery links after that decision.
5. Move rate-limit counters and short-lived duplicate suppression to shared storage before scaling out. Set retention and backups for private prayer requests with the church. Keep DB and object-storage credentials in backend environment settings.
6. Repeat the repository, publication, privacy, restoring-backup and role tests against staging. The React client continues using the same REST contract.
