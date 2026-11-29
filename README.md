# Mississauga Assembly Sunday School

A family-facing Sunday School website with a separate editorial workspace for teachers and administrators. The project pairs a React and TypeScript frontend with an independent Express REST API.

**Storage is temporary.** Lessons, edits, submissions, accounts, sessions and upload metadata reset whenever the backend restarts. The sample catalog is recreated at startup when enabled. Use a single running API instance during this prototype phase.

## Run locally

Install Node.js 22.15 or later and npm. Extract the project and run these commands from its root.

```sh
npm run deps
npm run setup
npm run dev
```

The first command installs both packages from their lockfiles. Setup creates a private `backend/.env` with unique local administrator and teacher credentials. It preserves an existing file. The development command starts both services. On Windows, `npm.cmd` works where a PowerShell execution policy restricts the npm script.

Open [Sunday School](http://localhost:5173) for the public site or [Staff sign in](http://localhost:5173/staff) for a dashboard. The [API health check](http://127.0.0.1:4100/api/health) reports the current storage mode. Stop both services with Ctrl+C.

### Staff sign-in

Read `ADMIN_USERNAME` and `ADMIN_PASSWORD` from your own backend environment to sign in as the administrator. The teacher uses `TEACHER_USERNAME` and `TEACHER_PASSWORD`. A successful login opens `/admin` or `/teacher` according to the server's role assignment. Keep the environment file private.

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
| `backend/src/repositories` | Repository contract, temporary data and the educational sample catalog |
| `docs` | Architecture, API, deployment and migration guides |

Read the [architecture and permission matrix](docs/ARCHITECTURE.md), [REST API reference](docs/API.md) and [hosting and storage guide](docs/DEPLOYMENT.md).

## Check and build

```sh
npm test
npm run build
```

The first command runs the Supertest API suite and the Vitest component suite. The build type-checks the frontend, produces route-split assets in `frontend/dist`, and prerenders seven public entry pages. Set `VITE_SITE_URL` to the real public origin before a production build.

To run the end-to-end suite, install Chromium once from the frontend directory and run Playwright.

```sh
cd frontend
npx playwright install chromium
npm run test:e2e
```

The browser suite starts fresh test services on ports 4182 and 5182. It covers mobile navigation, all activity types, staff review, uploaded media, permission boundaries and selected accessibility checks. To use an existing Chrome installation, set `E2E_BROWSER_CHANNEL=chrome` in the shell. API and browser tests generate temporary credentials themselves.

## Content handoff

The sample catalog includes three lessons, six challenges, two illustrative events and five starter FAQs. Sample dates are relative to the next Sunday in Toronto and do not represent a church schedule. The illustrations depict learning and nature. Event images are clearly identified as samples. The Scripture excerpts are labelled KJV.

Use `SEED_SAMPLES=false` to start with empty editorial collections. The church can supply its approved statement of faith, teacher biographies and photographs, confirmed event dates, and reviewed teaching materials through the CMS. Re-enter the initial account settings through the hosting provider’s secret controls when deploying.

The artwork was generated specifically for this project. Bricolage Grotesque, DM Sans and Instrument Serif are self-hosted from their Fontsource packages. Lucide supplies interface icons. The design takes general inspiration from the publisher’s Playroom theme. [Playroom by Qode Interactive](https://playroom.qodeinteractive.com/)
