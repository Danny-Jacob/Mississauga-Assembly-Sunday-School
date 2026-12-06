# Atlas migration report

The local application uses MongoDB Atlas database `mississauga_sunday_school`. Both the normal backend entry point and the seed command select that database explicitly. A read-only check of the default `test` database found zero application collections.

## Backup and import

The pre-cutover backup contains a verified Git bundle of commit `bfd7f9b`, a checksum of the private environment file, and a checksummed JSON snapshot outside the checkout. Its folder is `work/atlas-before-cutover-1795965676187` in the Codex workspace. The prototype was offline when the backup was taken. The snapshot was reconstructed from its original repositories. Its counts matched the preceding live administrator inventory. Both inventories had empty private inboxes, and the configured uploads directory contained no files.

The import preserved the original three lessons, six challenges, two events, five FAQs and site settings. Verification compared their IDs, revisions, timestamps, content and relationships against the snapshot. The previously empty announcement was filled with sample text. Both existing staff identities were provisioned using their configured credentials and roles. Passwords are stored as bcrypt hashes. Seed reruns preserved data fingerprints. The seed regression test also verifies that a deleted sample stays deleted and an edited account keeps its changes.

## Collection counts

Counts reflect the named application database after verification and cleanup. Sessions and submission receipts change during use.

| Collection | Records | Contents at cutover |
| --- | ---: | --- |
| lessons | 4 | 3 original published lessons and 1 new teacher draft |
| challenges | 7 | 6 original published activities and 1 new activity in review |
| events | 3 | 2 original published events and 1 draft workshop |
| teachers | 3 | 2 published fictional profiles and 1 profile in review |
| faqs | 6 | 5 original published FAQs and 1 archived sample |
| prayers | 3 | Fictional private requests, one each pending, reviewed and handled |
| questions | 3 | Fictional moderated submissions, one each pending, approved and rejected |
| settings | 1 | Original site settings, featured selections and a sample announcement |
| accounts | 2 | Existing administrator and teacher |
| media | 2 | Attachment metadata for two reused illustrations |
| assets.files | 2 | GridFS file descriptors |
| assets.chunks | 2 | Binary image data |
| sessions | 0 | Active verification sessions were signed out |
| receipts | 0 | Short-lived submission retry records |
| migrations | 2 | Initial staff and sample catalog markers |
| writeGuards | 3 | Transaction coordination for editorial changes, account administration and initialization |

Visitors can see five published FAQs and one approved visitor question. Prayer requests remain administrator-only. Visitors practise all six challenge types anonymously. The original exercise model grades submissions without retaining learner histories. Staff manage media through attachments in the existing lesson, event and teacher editors. The original discussion-sheet download is still available.

## Verification

| Check | Result |
| --- | --- |
| Backend | 31 tests passed using an isolated real MongoDB replica set, including startup failure, health reporting, empty-site initialization, validation, role checks, revision conflicts, submission retries, and GridFS rollback and byte ranges |
| Frontend | 6 component tests passed. TypeScript checks, Vite production build and prerendering of 7 public entry pages passed |
| Browser workflows | 12 Playwright tests passed against an isolated database on Atlas. Tests exercised all five editorial libraries through create, reload, publish, edit, unpublish and delete, plus staff accounts, moderation, settings, media, search, all six exercises and selected accessibility checks |
| Running application | Checked 19 public pages, 20 distinct same-origin links and 5 image URLs, all nine administrator management sections, and both teacher libraries. No browser runtime errors were observed |
| Process restart | Created and edited a private draft through the running API, confirmed its document directly in Atlas, restarted the backend on port 4100 and observed a different process ID. The existing staff cookie worked, the saved draft matched, the domain collections had identical fingerprints, and the GridFS image returned identical bytes. The check deleted its own draft afterward |
| Credentials | The existing backend environment file retained its original checksum and remains Git-ignored. A scan of all 50 frontend build artifacts found no configured backend credentials |

The production memory repository and temporary upload adapter were removed after hosted verification. The API health endpoint pings MongoDB. A database outage produces a failed startup or HTTP 503. Request throttling and the visitor's current challenge progress remain transient.

## Deployment

Set the existing `MONGODB_URI` in the backend host's secret configuration and allow its outbound address in Atlas Network Access. The backend selects the application database even when the URI omits a database name. The current local checkout already has the required configuration. Provider configuration is managed manually. See [deployment instructions](DEPLOYMENT.md) for hosting and backup details.
