# Application design

## Project structure

The React and TypeScript application lives in `frontend`. Route modules for the home page, lessons, challenges, events, about, prayer, questions and staff share presentation primitives and a credentialed API client. Express lives in `backend`. Routers validate requests and hand work to services. Services depend on a repository contract. Media storage has a separate adapter.

## Routes and features

| Visitor route | Purpose |
| --- | --- |
| / | Featured lesson, memory verse, challenge, events and community |
| /lessons and /lessons/:id | Searchable, filterable archive and teaching materials |
| /challenges and /challenges/:id | Six types of anonymous Bible activities |
| /events and /events/:id | Upcoming events, past highlights and galleries |
| /about | Sunday school, teacher profiles and approved statement of faith |
| /prayer | Private prayer submission |
| /questions | Published FAQs, approved questions and moderated intake |
| /staff | Staff sign-in |
| /admin/* and /teacher/* | Permission-specific workspaces |

## Permission matrix

| Action | Visitor | Teacher | Administrator |
| --- | --- | --- | --- |
| Read published content, try challenges, submit a prayer or question | Yes | Yes | Yes |
| Create teaching content, edit own drafts, submit for review | | Yes | Yes |
| Publish lessons or challenges and edit published originals | | | Yes |
| Manage events, galleries, FAQs, teachers, accounts and settings | | | Yes |
| Moderate questions, read or handle prayer requests | | | Yes |

Teachers can base a new draft on a published lesson or challenge without changing the public version. Staff account roles and public teacher profiles are separate. Every protected API request checks the current account and permissions.

## Models and API boundaries

Lessons contain Scripture, teaching text, activities, optional media and downloadable resources. Challenges reference lessons and hold private answer keys. Events have distinct editorial and calendar states. Teachers have public profile fields only. FAQs are curated. Visitor questions pass through an approval state and only the question, category and approved answer can appear publicly. Prayer records are private. Site settings select features by ID. Sessions store token digests and expiration times. The public API projects allowlisted fields from these models. Staff mutations validate complete inputs and revision numbers.

The API groups are `/api/auth`, `/api/public`, `/api/staff` and `/api/media`. See [the API reference](API.md) for endpoints. Replace the injected repository and media adapters to introduce MongoDB and object storage later.
