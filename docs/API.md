# REST API reference

All paths below are relative to `/api`. Successful responses use `{"data": ...}`. Errors use `{"error":{"message":"…","fields":{}}}`. Validation errors map field paths to readable messages. Every write requires the header `X-Sunday-School: web`. JSON writes use `Content-Type: application/json`. Uploads use multipart form data.

## Visitor and session endpoints

| Method and path | Result |
| --- | --- |
| GET /health | Pings the selected MongoDB database. Success returns `{"data":{"status":"ok","storage":"mongodb"}}`. A database outage returns HTTP 503 |
| GET /public/home | Curated published homepage records and public settings |
| GET /public/about | School information and published teacher profiles |
| GET /public/{lessons,challenges,events,teachers,faqs} | Paged published summaries |
| GET /public/{collection}/:id | A published detail record. Lessons include associated published challenges |
| POST /public/challenges/:id/attempt | Grades an anonymous attempt and returns incorrect question IDs or a success message |
| POST /public/prayers | Receives a private request and returns a receipt |
| POST /public/questions | Receives a question with pending status |
| GET /public/questions | Paged published FAQs and approved, edited visitor questions with answers |
| POST /auth/login | Accepts username and password, sets an HTTP-only session cookie and returns public staff identity |
| GET /auth/status | Current identity or null |
| GET /auth/session | Requires an active staff session |
| POST /auth/logout | Revokes the session and expires its cookie |
| GET or HEAD /media/:id | Serves an authorized image, video or downloadable PDF. Supports byte ranges |

Lists accept `page` and `limit` (default 12, maximum 100). Search uses `q`. Supported filters include `ageGroup` for lessons, `type` and `difficulty` for challenges, `stage` for events and `category` for questions. The list envelope has `items`, `page`, `pages` and `total`.

Send a prayer as `{name?, email?, anonymous?, message, website?, submissionId?}`. Send a question as `{name?, category, message, website?, submissionId?}`. The optional honeypot `website` must be empty. Messages have a 5–2,500 character limit. Anonymous prayer requests discard name and email, including values supplied by a caller. The form generates a random UUID v4 for each submission and reuses it when retrying the same payload. Within 45 seconds of acceptance, retries with that ID receive the original receipt. A different payload with that ID returns 409. Requests without an ID are stored individually.

## Challenge contract

Each published question provides its opaque ID, prompt and appropriate options, slots, left-hand prompts and hint. Submit `{"answers":{"question-id":["participant response"]}}`. The response contains `correct`, `incorrect` and `message`. Missing responses are marked for retry.

| Type | Staff configuration | Assessment |
| --- | --- | --- |
| blanks | One `___` per answer in the prompt | Case, punctuation and extra spaces are normalized |
| choice | Options, answer values, multiple-selection switch | Compares the complete selection, independent of order |
| sequence | Items in their intended order | Public items are shuffled. Grading checks the full order |
| match | Left prompts and corresponding right values | Right-hand candidates are shuffled independently |
| boolean | One of True or False | Checks the selected value |
| words | Options and the expected word for each `___` | Checks chosen words in verse order |

The public API keeps the key and success message on the server until grading. Candidate words and match choices are included where a visitor needs them. Staff preview uses the same projection and grading functions as the public player.

## Staff endpoints

| Method and path | Access and operation |
| --- | --- |
| GET /staff/overview | Role-specific counts and recently updated records |
| GET /staff/content/:kind | Accessible drafts and published records with search, editorial status and paging |
| GET /staff/content/:kind/:id | Authorized full editorial record |
| POST /staff/content/:kind | Create with `{record}` |
| PUT /staff/content/:kind/:id | Replace with `{record,revision}` |
| DELETE /staff/content/:kind/:id | Delete with `{revision}`. Teachers may remove only their own draft challenges |
| POST /staff/challenge-preview | Validate a builder record and project the playable questions |
| POST /staff/challenge-preview/check | Grade `{record,answers}` for staff preview |
| POST /staff/uploads/:purpose | Upload one binary field named `file` |
| GET /staff/options/:kind | Administrator selection list. Optionally filter by editorial status |
| POST /staff/lessons/:id/assign-challenge | Administrator links `{challengeId,revision}` to a lesson |
| GET /staff/{prayers,questions} | Administrator-only inboxes with search, paging and status filters |
| PATCH /staff/prayers/:id | Set `status` to pending, reviewed or handled with a revision |
| PATCH /staff/questions/:id | Save message, category, answer, revision and pending, approved or rejected status |
| DELETE /staff/{prayers,questions}/:id | Remove a private submission with its revision |
| GET, PUT /staff/settings | Read settings or replace via `{record,revision}` as administrator |
| GET, POST /staff/accounts | Administrator lists safe account fields or creates an account |
| PUT, DELETE /staff/accounts/:id | Administrator updates or removes an account with a revision |

Content kinds are lessons, challenges, events, teachers and faqs. Staff content writes use the schemas in `backend/src/validators/content.js`. The staff UI submits only editable fields. Creation generates an ID, revision, owner and timestamp on the server. Always send the revision returned by the last read. A 409 means the record changed or a relationship prevents the action.

For prayer and Q&A moderation, changing status takes effect on the next public read. A question must have an answer to be approved. Only the edited question, answer, category and public identifier can be returned. Administrators can withdraw an answer by returning it to pending or rejected.

## Media

Teachers may use lesson-image, lesson-video and lesson-resource. Administrators can also use event-image, event-video and teacher-image. Images accept JPEG, PNG or WebP up to 6 MiB. The server checks the detected format, decodes and re-encodes to WebP, removes image metadata and limits dimensions. MP4 and WebM video are capped at 30 MiB. PDF resources are capped at 8 MiB and served as attachments.

The upload receipt contains a URL like `/api/media/<id>`. Saving the record attaches that asset. Before publication, only the uploader or an administrator can read it. Publication makes referenced media available to visitors. Uploaded files outside published content retain private access rules. External video fields also accept standard YouTube watch links, youtu.be links and Vimeo video links.

## HTTP status conventions

Use 200 for reads and successful updates, 201 for creation and received forms, 400 for unreadable bodies, 401 for missing or expired sessions, 403 for denied permissions or origins, 404 for unknown or unpublished records, 409 for conflicts, 413 for size limits, 415 for unsupported files, 422 for invalid values and 429 for throttling. Database unavailability returns 503. Production responses omit stack traces. Request logs record method, status and duration.

GET /public/page-copy returns the administrator-defined headings and introductions keyed by public page. Administrators edit these through PUT /staff/settings using pageCopy and the current settings revision. Each heading permits 160 characters and each introduction permits 900. Blank values restore the built-in page wording.
