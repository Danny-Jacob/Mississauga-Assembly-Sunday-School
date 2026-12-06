# Mississauga Assembly Sunday School

A family-facing Sunday School website with a separate editorial workspace for teachers and administrators. The project pairs a React and TypeScript frontend with an independent Express REST API.

The Express API stores application records, staff sessions and uploaded files in the **`mississauga_sunday_school`** MongoDB Atlas database. It selects that database explicitly, even when the URI has no database path.

## Run locally

From the configured checkout, run `npm run dev` to start the backend and frontend. On Windows, use `npm.cmd run dev` when PowerShell restricts npm scripts.

For a fresh checkout, install Node.js 22.15 or later, run `npm run deps` and `npm run setup`, then set `MONGODB_URI` in `backend/.env` before starting the app. Setup preserves an existing environment file.

Open [Sunday School](http://localhost:5173) for the public site or [Staff sign in](http://localhost:5173/staff) for a dashboard. The [API health check](http://127.0.0.1:4100/api/health) reports the current storage mode. Stop both services with Ctrl+C.

### Staff sign-in

For the two bootstrap accounts, read `ADMIN_USERNAME` and `ADMIN_PASSWORD` from your own backend environment to sign in as the administrator. The teacher uses `TEACHER_USERNAME` and `TEACHER_PASSWORD`. A successful login opens `/admin` or `/teacher` according to the server's role assignment. Keep the environment file private. Subsequent account edits and password changes persist in Atlas.

Teachers can save incomplete lesson and challenge drafts, complete them and submit them for review. A teacher can copy published teaching material into a new draft. Administrators review and publish content, manage staff, moderate Q&A, and handle private prayer requests. Staff account edits invalidate that account’s active sessions.

## Public experience

- The homepage brings together the weekly lesson, memory verse, featured activity, upcoming event, past highlight and community links.
- Lessons support search, age groups, pagination, Scripture references, discussion questions, images, video and downloadable teaching materials.
- Visitors can play six activity types anonymously. The API checks answers, allows retries and returns feedback. Progress exists only in the current page.
- Events have independent calendar and editorial states. Galleries enlarge on request. Video loads after the visitor chooses to play it.
- Prayer submissions are private. Choosing anonymous discards the name and email on the server. Public Bible Q&A includes published FAQs and approved answers. Submitted names are excluded.
- Administrators can edit the school introduction, homepage announcement, featured records, weekly verse and church-approved statement of faith.

## Project map

| Location | Responsibility |
| --- | --- |
| `frontend/src/app`, `pages`, `components` | Site shell, page metadata, public routes and shared interactions |
| `frontend/src/features` | Guest activities, forms and the staff CMS |
| `frontend/src/services`, `hooks` | API calls, cancellation, short-lived public caching and upload progress |
| `frontend/public/art` | Four original storybook illustrations with two WebP sizes each |
| `backend/src/routes`, `validators` | Public and protected REST endpoints and input schemas |
| `backend/src/services` | Authorization, publication rules, grading, intake and media handling |
| `backend/src/repositories` | MongoDB repositories, GridFS uploads and versioned sample migrations |
| `docs` | Architecture, API, deployment and migration guides |

Read the [architecture and permission matrix](docs/ARCHITECTURE.md), [REST API reference](docs/API.md) and [hosting and storage guide](docs/DEPLOYMENT.md).

## Check and build

```sh
npm test
npm run build
```

Backend and browser tests use a disposable replica set. Put `mongod` on PATH, set `MONGOD_BINARY` to its executable, or supply `MONGODB_TEST_URI` for a test replica set. Each fixture creates a uniquely named `ss_qa_…` database and drops it after use. The application database is reserved for the running site.

The first command runs the Supertest API suite and the Vitest component suite. The build type-checks the frontend, produces route-split assets in `frontend/dist`, and prerenders seven public entry pages. Set `VITE_SITE_URL` to the real public origin before a production build.

To run the end-to-end suite, install Chromium once from the frontend directory and run Playwright.

```sh
cd frontend
npx playwright install chromium
npm run test:e2e
```

The browser suite starts fresh test services on ports 4182 and 5182. It covers mobile navigation, all activity types, staff review, uploaded media, permission boundaries and selected accessibility checks. To use an existing Chrome installation, set `E2E_BROWSER_CHANNEL=chrome` in the shell. API and browser tests generate temporary credentials themselves.

## Content handoff

The populated catalog contains four lessons, seven challenges, three events, six FAQs, three teacher profiles, three private prayers and three moderated questions. The two staff accounts use your existing backend credentials. The homepage includes a sample announcement. Two illustrations are stored in GridFS, and the original lesson resources keep their URLs. Sample calendar dates are set once during import.

`SEED_SAMPLES=true` enables one-time sample initialization. To populate a configured database explicitly, run `npm run seed --prefix backend`. Versioned migrations preserve later edits and deletions. Use `SEED_SAMPLES=false` for a fresh installation that only needs settings and staff accounts. Changing that flag preserves existing records.

The artwork was generated specifically for this project. Bricolage Grotesque, DM Sans and Instrument Serif are self-hosted from their Fontsource packages. Lucide supplies interface icons. The design takes general inspiration from the publisher’s Playroom theme. [Playroom by Qode Interactive](https://playroom.qodeinteractive.com/)

## Client and CMS workflow

Visitors use the public pages to read published lessons, meet teachers, browse events, open resources, practise challenges, submit a private prayer or ask a question. React sends requests to Express under `/api`. Express validates input and checks permissions before reading or writing Atlas. Public responses exclude draft content, private prayers and challenge answer keys.

Sign in at `/staff`. Administrators use the overview and individual libraries to create a draft, edit it, publish it, or withdraw it by returning it to draft. The editor supports six exercise types and media attachments. Delete from the library after confirming the record. Reassign linked challenges before deleting their lesson. Teachers work in their own drafts and submit them for administrator review.

Use **Question moderation** to edit and approve a public answer, **Prayer requests** to review private submissions, **Staff accounts** to manage access, and **Site settings** for the school introduction, faith statement, announcement, weekly verse and featured content. Public teacher profiles and staff login accounts are separate. In Site settings, choose a public page to change its heading and introduction. Blank fields use the original wording. Shared navigation labels and interface wording are maintained in frontend source.

## Production output

Run `npm run build` in the project root. The frontend build type-checks TypeScript and generates `frontend/dist`. The backend build syntax-checks the JavaScript and packages the runtime and bundled illustrations into `backend/dist`. Start the compiled backend from the backend directory with `node dist/server.js`. The backend needs its package manifest, production dependencies and private environment settings. Hosting is manual.
