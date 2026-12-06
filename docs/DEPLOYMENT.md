# Manual hosting

Run `npm run build` at the root. Serve `frontend/dist` as static files, resolving existing prerendered pages first and other client routes through `index.html`. Forward `/api/*` to Express before applying the frontend fallback. Set `VITE_SITE_URL` before building to generate the correct canonical URLs and sitemap.

Install backend runtime dependencies and run `node dist/server.js` from the backend folder. Keep `backend/package.json` alongside the build for ESM support. Provide the variables in `backend/.env.example` privately on the backend, including `MONGODB_URI`, the initial staff credentials, `NODE_ENV=production` and the exact HTTPS frontend origin. Configure trusted proxy hops for your infrastructure. Allow the backend’s egress IP in Atlas. Check `/api/health` for MongoDB readiness.

Back up the entire `mississauga_sunday_school` database including its GridFS collections. Restrict access to backups containing private prayer requests and account records. Configure HTTPS, static security headers and caching on your chosen host.
