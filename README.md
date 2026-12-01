<p align="center">
  <img src="src/assets/logo.png" alt="Sallihha logo" width="160" />
</p>

# Sallihha | Electronic Device Repair Marketplace

**From repair request to responsible outcome.**

![Phase](https://img.shields.io/badge/Milestone-Phase%205-087E83) ![React](https://img.shields.io/badge/React-19-149ECA) ![Express](https://img.shields.io/badge/Express-5-333333) ![MongoDB](https://img.shields.io/badge/Database-MongoDB-47A248)

**SWE 363 — Web Engineering · Team 17 · Section F11**
**Phase 5 — Full-Stack Integration**

![Tests](https://img.shields.io/badge/Automated%20tests-51%2F51-brightgreen) ![Audit](https://img.shields.io/badge/npm%20audit-0%20reported%20findings-brightgreen)

## Table of contents

- [Overview and objectives](#1-overview-and-objectives)
- [User roles and features](#2-user-roles-and-features)
- [Repair lifecycle](#3-repair-lifecycle)
- [Architecture and technology](#4-architecture-and-technology)
- [Database design](#5-database-design)
- [REST API reference](#6-rest-api-reference)
- [Authentication and security](#7-authentication-and-security)
- [Installation and configuration](#8-installation-and-configuration)
- [Using the application](#9-using-the-application)
- [Project structure](#10-project-structure)
- [Testing and verification](#11-testing-and-verification)
- [Troubleshooting](#12-troubleshooting)
- [Team collaboration](#13-team-collaboration)
- [Limitations and future work](#14-limitations-and-future-work)
- [Documentation and AI disclosure](#15-documentation-and-ai-disclosure)

- [Detailed implementation guide](#16-detailed-implementation-guide)

- [Database field reference](#17-database-field-reference)

- [API usage examples and operational workflows](#18-api-usage-examples-and-operational-workflows)

- [Automated test inventory](#19-automated-test-inventory)

- [Final acceptance checklist](#20-final-acceptance-checklist)

- [Source file map](#21-source-file-map)

## 1. Overview and objectives

Sallihha (صلّحها) connects owners of electronic devices with independent repair technicians. Rather than relying on scattered advertisements or informal recommendations, customers can describe a fault, compare offers, select a provider, and follow a structured repair process. Technicians gain access to relevant repair opportunities, while administrators maintain categories, accounts and platform integrity.

The platform also addresses electronic waste: when a device cannot be repaired, the customer can record a responsible outcome rather than treating every failed repair as disposal.

### Project objectives

- Make repair services easier to discover and compare.
- Provide transparent pricing, technician profiles and customer ratings.
- Make repair progress visible to both parties.
- Support responsible decisions for unrepairable devices.
- Protect accounts and user-owned resources through server-side controls.
- Provide administrative oversight and traceable moderation decisions.

### Evolution from Phase 4 to Phase 5

| Area | Phase 4 prototype | Phase 5 implementation |
| --- | --- | --- |
| Application state | Browser-based demonstration state | REST API data and TanStack Query cache |
| Authentication | Simulated account workflows | Password hashing, activation email and server-managed sessions |
| Persistence | Browser-local data | MongoDB documents and indexes |
| Uploads | Simulated image handling | Validated multipart uploads and protected file retrieval |
| Business rules | Frontend simulation | Express services, validators and Mongoose constraints |
| Moderation | Prototype interactions | Persistent reports, evidence, decisions and audit logs |
| Notifications | Prototype functionality | Persistent user-specific notifications with polling |

The legacy `AppStore` provider is removed in the integrated snapshot. Some prototype utilities and fixtures remain for existing frontend tests; they should not be mistaken for the live backend.

## 2. User roles and features

| Capability | Customer | Freelancer | Administrator |
| --- | --- | --- | --- |
| Public registration and activation | Yes | Yes | No |
| Create repair requests | Yes | No | No |
| Submit repair offers | No | Yes | No |
| Accept or reject offers | Yes | No | No |
| Update repair stages | View | Assigned repairs | Oversight |
| Select unrepairable outcome | Yes | No | No |
| Submit reviews | Eligible repairs | No | No |
| Submit reports | Yes | Yes | No |
| Manage users, categories and reports | No | No | Yes |

### Customer workspace

Customers can create requests using an active device category, title, device model (optional), description and photos. They can inspect received offers, review provider profiles, accept or reject offers, follow repair history, record outcomes and submit eligible reviews. Reports and notifications provide additional accountability.

### Freelancer workspace

Freelancers maintain their profile and repair categories, browse relevant requests, submit or withdraw pending offers and manage assigned repairs. They update repair stages, complete successful repairs or mark a device unrepairable, and can report inappropriate activity.

### Administrator workspace

Administrators view platform statistics and filters, inspect users and freelancer profiles, manage categories, suspend or reactivate accounts, review reports and evidence, and record moderation decisions. Supported report decisions are dismissal, content removal/restriction and account suspension. Audit logs record administrative actions.

### Notifications

Notifications cover new offers, accepted/rejected offers, progress updates, completed/unrepairable repairs, recorded outcomes, report resolution and account status changes. The notification query is scoped to the signed-in user and configured to poll every 15 seconds and refresh on window focus. Users can mark one or all notifications as read.

## 3. Repair lifecycle

```mermaid
flowchart TD
    A[Customer posts request] --> B[Awaiting Offers]
    B --> C[Freelancer submits offer]
    C --> D{Customer accepts?}
    D -->|Reject| B
    D -->|Accept| E[In Progress: Diagnosis Confirmed]
    E --> F[In Repair]
    F --> G[Ready for Pickup]
    G --> H[Closed: Completed]
    E --> I[Awaiting Customer Decision]
    F --> I
    I --> J[Customer selects outcome]
    J --> K[Closed]
```

This is a conceptual workflow, not an exhaustive state-transition specification. Server-side services determine whether a particular action is permitted.

| Request status | Meaning |
| --- | --- |
| Awaiting Offers | Available for eligible repair providers |
| In Progress | An offer has been accepted and a freelancer assigned |
| Awaiting Customer Decision | Device marked unrepairable; customer outcome required |
| Closed | Final repair outcome recorded |

Repair stages are `Diagnosis Confirmed`, `In Repair` and `Ready for Pickup`. Final outcomes are `Completed`, `Returned to Customer`, `Donated`, `Reused for Parts` and `Recycled`.

Offer statuses are `Pending`, `Accepted`, `Rejected`, `Not Selected` and `Withdrawn`. Only pending offers can be accepted or withdrawn, subject to ownership and request-state checks. Database indexes constrain duplicate pending offers and multiple accepted offers for one request.

## 4. Architecture and technology

```mermaid
flowchart LR
    U[Browser] --> F[React / TanStack Start]
    F --> Q[TanStack Query and API client]
    Q -->|HTTP + session cookie| A[Express REST API]
    A --> M[Authentication / authorization / validation]
    M --> C[Controllers]
    C --> S[Business services]
    S --> D[(MongoDB via Mongoose)]
    S --> P[Protected local upload storage]
    S --> E[Email transport]
```

The frontend is responsible for presentation, navigation, form feedback and API state. The backend is the authority for authentication, permissions, validation and business rules. Controllers translate HTTP requests into service calls; services coordinate domain operations; models enforce document structure and indexes.

| Layer | Technologies | Purpose |
| --- | --- | --- |
| UI | React 19, Tailwind CSS, Radix UI, Lucide | Responsive role-specific interfaces |
| Routing and build | TanStack Start, TanStack Router, Vite 8.4.0 | File-based routing and client/SSR builds |
| Server state | TanStack Query 5 | Fetching, caching, mutations and invalidation |
| Visualization | Recharts | Administrative charts |
| API | Node.js, Express 5 | REST endpoints and middleware |
| Database | MongoDB, Mongoose 9 | Persistent domain records and indexes |
| Security | bcrypt, cookie-parser, cors, express-rate-limit | Account and request protection |
| Uploads | Multer, file-type | Multipart parsing and content validation |
| Email | Nodemailer | Activation messages |
| Validation dependency | Zod 4.6.7 | Frontend dependency; backend uses dedicated validators and Mongoose |
| Testing | Vitest, Node.js test runner | Frontend and backend automated tests |

## 5. Database design

The backend defines ten Mongoose models under `server/models/`.

| Model | Purpose and principal relationships |
| --- | --- |
| User | Identity, role, account status, password hash and freelancer category references |
| Category | Device category name and availability |
| RepairRequest | Customer, category, description, photo references, assigned freelancer, accepted offer, stage, history and outcome |
| Offer | Request, freelancer, price, note and offer status |
| Review | Request, customer, freelancer, rating and review content |
| Report | Reporter, target type/identifier, reason, evidence, status and moderation decision |
| Notification | Recipient, event type, message, optional request reference and read state |
| AuditLog | Administrative actor, action and target information |
| Session | User session token hash and expiry information |
| ActivationToken | Account activation token hash and expiry information |

```mermaid
erDiagram
    USER ||--o{ REPAIR_REQUEST : creates
    CATEGORY ||--o{ REPAIR_REQUEST : classifies
    USER }o--o{ CATEGORY : specializes_in
    REPAIR_REQUEST ||--o{ OFFER : receives
    USER ||--o{ OFFER : submits
    REPAIR_REQUEST ||--o| REVIEW : has
    USER ||--o{ REVIEW : participates_in
    USER ||--o{ REPORT : submits
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ SESSION : authenticates
    USER ||--o| ACTIVATION_TOKEN : activates
    USER ||--o{ AUDIT_LOG : performs
```

The diagram represents logical relationships, not SQL tables. MongoDB references and application services enforce relationships; they are not relational foreign-key constraints.

### Integrity and storage

- User email and category name uniqueness are enforced by indexes; category uniqueness is case-insensitive.
- Partial unique indexes restrict pending and accepted offers.
- A request can have at most one review; ratings must be between 1 and 5.
- Session and activation token collections use expiry indexes.
- Repair requests require a description of 20–1000 characters and 1–4 photos.
- Photo and evidence files are stored locally under `server/uploads/`; MongoDB stores their references and associated metadata.

## 6. REST API reference

Local base URL: `http://localhost:5001/api`. Paths below are relative to this base. Protected endpoints require a valid session cookie and appropriate role/ownership checks.

### Account authentication

| Method | Endpoint | Handler |
| --- | --- | --- |
| POST | `/auth/register` | `register` |
| POST | `/auth/activate` | `activate` |
| POST | `/auth/resend-activation` | `resend` |
| POST | `/auth/login` | `login` |
| GET | `/auth/me` | `getCurrentUser` |
| POST | `/auth/logout` | `logout` |

### Public categories

| Method | Endpoint | Handler |
| --- | --- | --- |
| GET | `/categories` | `listActiveCategories` |

### Customer requests

| Method | Endpoint | Handler |
| --- | --- | --- |
| POST | `/requests` | `createRequest` |
| GET | `/requests` | `listRequests` |
| GET | `/requests/:id/photos/:filename` | `getPhoto` |
| GET | `/requests/:id` | `getRequest` |
| GET | `/requests/:id/offers` | `listRequestOffers` |
| PATCH | `/requests/:id/outcome` | `chooseOutcome` |
| POST | `/requests/:id/review` | `submitReview` |
| GET | `/requests/:id/review` | `getReview` |

### Freelancer workspace

| Method | Endpoint | Handler |
| --- | --- | --- |
| GET | `/freelancer/profile` | `getProfile` |
| PATCH | `/freelancer/profile` | `updateProfile` |
| GET | `/freelancer/requests` | `listRelevantRequests` |
| GET | `/freelancer/requests/:id` | `getRelevantRequestDetails` |
| GET | `/freelancer/repairs` | `listAssignedRepairs` |
| GET | `/freelancer/repairs/:id` | `getAssignedRepairDetails` |
| POST | `/freelancer/requests/:id/offers` | `submitOffer` |
| GET | `/freelancer/offers` | `listFreelancerOffers` |
| PATCH | `/freelancer/offers/:id/withdraw` | `withdraw` |
| PATCH | `/freelancer/repairs/:id/stage` | `updateStage` |
| PATCH | `/freelancer/repairs/:id/complete` | `complete` |
| PATCH | `/freelancer/repairs/:id/unrepairable` | `unrepairable` |

### Customer offer decisions

| Method | Endpoint | Handler |
| --- | --- | --- |
| PATCH | `/offers/:id/accept` | `accept` |
| PATCH | `/offers/:id/reject` | `reject` |

### Freelancer profiles and reviews

| Method | Endpoint | Handler |
| --- | --- | --- |
| GET | `/freelancers/:id/reviews` | `listFreelancerReviews` |
| GET | `/freelancers/:id` | `getPublicProfile` |

### Reports and evidence

| Method | Endpoint | Handler |
| --- | --- | --- |
| POST | `/reports` | `submitReport` |
| GET | `/reports` | `listReports` |
| GET | `/reports/:id/evidence/:filename` | `getEvidence` |

### Notifications

| Method | Endpoint | Handler |
| --- | --- | --- |
| GET | `/notifications` | `listNotifications` |
| PATCH | `/notifications/read-all` | `markAllRead` |
| PATCH | `/notifications/:id/read` | `markRead` |

### Administration

| Method | Endpoint | Handler |
| --- | --- | --- |
| GET | `/admin/users` | `listUsers` |
| GET | `/admin/users/:id` | `getUserDetails` |
| PATCH | `/admin/users/:id/status` | `changeUserStatus` |
| GET | `/admin/freelancers` | `listFreelancers` |
| GET | `/admin/freelancers/:id` | `getFreelancerDetails` |
| GET | `/admin/categories` | `listCategories` |
| POST | `/admin/categories` | `createCategory` |
| PATCH | `/admin/categories/:id` | `editCategory` |
| DELETE | `/admin/categories/:id` | `deleteCategory` |
| GET | `/admin/reports` | `listReports` |
| GET | `/admin/reports/:id` | `getReportDetails` |
| PATCH | `/admin/reports/:id/review` | `reviewReport` |
| PATCH | `/admin/reports/:id/resolve` | `moderateReport` |
| GET | `/admin/dashboard` | `getDashboard` |
| GET | `/admin/audit-logs` | `listAuditLogs` |

### Health and response conventions

`GET /health` returns HTTP 200 when MongoDB is connected, otherwise 503. Typical successful responses contain `success: true` and a `data` object; errors contain `success: false` and an error object with a code and message. Response details vary by endpoint.

| HTTP status | Meaning |
| --- | --- |
| 200 / 201 | Successful retrieval, update or creation |
| 400 | Invalid input or identifier |
| 401 | Authentication required or invalid session |
| 403 | Forbidden role, resource action or request origin |
| 404 | Resource or endpoint not found |
| 409 | Conflict with existing data or workflow state |
| 413 | JSON payload exceeds the configured limit |
| 429 | Rate limit exceeded |
| 500 / 503 | Server error or unavailable service |

## 7. Authentication and security

Public registration supports customers and freelancers; administrator accounts are provisioned internally. Registration validates account fields, hashes passwords and issues an activation token. Login creates a server-managed session and returns a cookie. Protected requests authenticate the session and enforce role and resource ownership restrictions.

| Control | Implementation |
| --- | --- |
| Passwords | bcrypt, 12 rounds; minimum 8 characters with letter and number; maximum 72 UTF-8 bytes |
| Activation | Random tokens, 24-hour expiry |
| Sessions | 30-minute inactivity limit; 24-hour maximum lifetime |
| Cookies | HttpOnly, SameSite Strict; Secure in production |
| Authorization | Authentication and role middleware plus service-level ownership checks |
| CSRF | Origin/Referer validation for state-changing requests |
| CORS | Configured frontend origin with credentials |
| Rate limits | Login: 10/15 min; registration: 10/hour; activation: 20/15 min; resend: 5/15 min |
| Uploads | File size, declared MIME type and detected content checks |
| Suspension | Account restrictions and session invalidation |
| Accountability | Administrative audit records and centralized errors |

Repair photos: JPEG, PNG or WebP, up to four files, 5 MiB each. Report evidence: one JPEG, PNG, WebP or PDF, up to 5 MiB. Upload validation is not equivalent to malware scanning.

## 8. Installation and configuration

### Prerequisites

- Node.js 22.12 or newer (compatible with the locked dependencies) and npm.
- MongoDB running locally or an accessible development MongoDB deployment.
- Git and a modern browser.
- Mailpit for the recommended local activation-email workflow, or another supported email transport.

### Install

```bash
git clone https://github.com/5cvi9/Sallihha-SWE363.git
cd Sallihha-SWE363
# Select the approved Phase 5 branch if it has not yet been merged to main.
npm ci
npm --prefix server ci
test -f server/.env || cp server/.env.example server/.env
```

Do not overwrite an existing private `.env` without backing it up. Never commit credentials.

### Local environment example

Edit `server/.env` locally. The following values are examples, not shared credentials:

```dotenv
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB_NAME=sallihha_dev
CLIENT_ORIGIN=http://localhost:3000
APP_BASE_URL=http://localhost:3000
EMAIL_MODE=mailpit
SMTP_FROM=Sallihha <no-reply@example.com>
SEED_ADMIN_PASSWORD=
SEED_CUSTOMER_PASSWORD=
SEED_FREELANCER_PASSWORD=
```

Fill the three seed passwords with distinct valid local passwords before running the seed script.

| Variable | Purpose |
| --- | --- |
| PORT / NODE_ENV | Backend port and runtime environment |
| MONGODB_URI / MONGODB_DB_NAME | MongoDB connection and selected database |
| CLIENT_ORIGIN | Allowed browser origin; must match the frontend URL exactly |
| APP_BASE_URL | Base URL used in activation links |
| EMAIL_MODE | `mailpit`, `ethereal` or `smtp` |
| SMTP_FROM | Sender address for Mailpit/SMTP |
| SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD | Additional settings for real SMTP mode; add locally when needed |
| SEED_*_PASSWORD | Local demonstration account passwords |
| VITE_API_BASE_URL | Optional frontend environment variable; defaults to `http://localhost:5001/api` |

Mailpit mode uses the fixed SMTP address `127.0.0.1:1025` in `emailService.js`; SMTP environment variables apply to `smtp` mode, not Mailpit mode.

On macOS with Homebrew, install and start Mailpit before registering a new account:

```bash
brew install mailpit
brew services start mailpit
```

Open [the local Mailpit inbox](http://127.0.0.1:8025), register an account and follow its activation link. If email delivery fails, use the resend activation flow after restoring the mail service. Run only one Mailpit instance and one backend listener.

Mailpit uses localhost SMTP port 1025. Its usual web inbox is `http://localhost:8025`. Ethereal is a test transport, not real email delivery; the current UI does not expose its preview URL. Production SMTP requires valid credentials and transport settings. Mailpit and Ethereal are blocked in production mode.

### Initialize a fresh development database

```bash
npm --prefix server run db:init
npm --prefix server run seed
```

Run these only against an intended development database after reviewing the scripts. Do not seed production or reset a teammate's database.

### Start the application

Terminal 1:

```bash
npm --prefix server run dev
```

Terminal 2:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Keep both terminals running. Check the API separately:

```bash
curl http://localhost:5001/api/health
```

Expected healthy response:

```json
{"success":true,"message":"Sallihha API is running","database":"connected"}
```

## 9. Using the application

### Demonstration accounts

| Role | Email | Password source |
| --- | --- | --- |
| Administrator | admin@sallihha.sa | SEED_ADMIN_PASSWORD |
| Customer | customer@sallihha.sa | SEED_CUSTOMER_PASSWORD |
| Freelancer | freelancer@sallihha.sa | SEED_FREELANCER_PASSWORD |

These accounts are created by the development seed script. Existing accounts may retain previously configured passwords or account status; changing an environment variable alone is not a password reset.

### Suggested demonstration scenario

1. Sign in as a customer and create a laptop repair request with a valid description and photo.
2. In a separate browser profile, sign in as a freelancer with a matching category and submit an offer.
3. Return to the customer account, inspect the offer and accept it.
4. Update the assigned repair through its stages as the freelancer.
5. Complete the repair and inspect the customer history and review workflow.
6. Use a separate request to demonstrate the unrepairable-device decision workflow.
7. Submit a report with evidence and inspect it as an administrator.
8. Verify notification delivery and read-state persistence across refreshes.

Use separate browser profiles or normal/private windows to avoid sharing the same session cookie. Use fresh test uploads; old attachments are not included in source archives.

## 10. Project structure

```text
Sallihha/
├── src/
│   ├── assets/              # Branding assets
│   ├── components/          # Shared UI, layout, reports and notifications
│   ├── context/             # Authentication context
│   ├── hooks/               # Role-specific queries and mutations
│   ├── lib/                 # API clients and utilities
│   ├── routes/              # Public and role-specific pages
│   └── test/                # Frontend tests
├── server/
│   ├── config/              # Database, authentication and upload settings
│   ├── controllers/         # HTTP request handlers
│   ├── middleware/          # Security, upload and error middleware
│   ├── models/              # Mongoose schemas and indexes
│   ├── routes/              # REST API route definitions
│   ├── scripts/             # Database initialization and demo seeding
│   ├── services/            # Domain logic and email delivery
│   ├── tests/               # Backend tests
│   ├── utils/               # Storage, token and error helpers
│   ├── validators/          # Request validation
│   ├── .env.example
│   ├── app.js
│   └── index.js
├── docs/README-Phase4.md
├── AI_USAGE.md
├── README.md
├── package.json
└── vite.config.js
```

## 11. Testing and verification

```bash
npm test                    # Frontend
npm run test:backend        # Backend
npm run test:all            # Both suites
npm run build               # Client and SSR build
```

Backend model tests connect directly to `mongodb://127.0.0.1:27017/sallihha_test`. Start local MongoDB before running them; keep this database isolated from application data.

### Final regression results — 1 December 2026

| Suite | Passed | Failed |
| --- | ---: | ---: |
| Frontend | 28 | 0 |
| Backend authorization | 9 | 0 |
| Backend models | 14 | 0 |
| Total | 51 | 0 |

The integrated staging snapshot `7471010` (PR #59) was tested after the Vite and Zod upgrades on 1 December 2026. All 51 automated tests passed, with no failures or skipped backend tests. The Vite 8.4.0 client build completed in 892 ms and the SSR build in 474 ms. These timings describe compilation on the development machine, not application response latency.

### Dependency security verification

| Dependency | Previous version | Updated version | Result |
| --- | --- | --- | --- |
| Vite | 8.1.5 | 8.4.0 | Reported findings resolved |
| Zod | 3.25.76 | 4.6.7 | Reported finding resolved |
| Frontend audit | 2 high-severity findings | 0 findings | Passed |
| Backend audit | 0 findings | 0 findings | Passed |

```bash
npm audit
npm --prefix server audit
```

Both commands reported `found 0 vulnerabilities`. This is a dependency advisory check, not a comprehensive penetration test. The non-blocking `vite-tsconfig-paths` notice remains.

### Requirements-oriented verification matrix

| Functional area | Implementation evidence | Verification |
| --- | --- | --- |
| Shared accounts | Auth routes, service, context and pages | Registration, activation, login/logout and role restrictions |
| Customer requests | Request routes, model and customer hooks | Valid request creation, photos, offers and history |
| Freelancer workflow | Freelancer/offer/repair services and pages | Matching categories, offers, assigned repairs and progress |
| Responsible outcomes | Repair and request services | Unrepairable decision and closed outcome |
| Reviews | Review model/service and customer details | Rating range and one review per request |
| Administration | Admin routes, service and hooks | Users, categories, reports, moderation and audit records |
| Notifications | Notification model/service and bell | Event delivery, read state and user isolation |

The matrix describes verification targets and implementation locations; it is not a certification that every scenario passed.

### Recorded live API checks

| Check | Expected and previously observed |
| --- | --- |
| GET /api/health | 200 |
| GET /api/admin/users without session | 401 |
| GET /api/notifications without session | 401 |
| GET /api/requests without session | 401 |
| POST /api/auth/login with disallowed origin | 403 |

Remaining direct security checks include cross-account notification ownership and attempting to accept a withdrawn offer. The dependency findings were resolved in PR #59. The core browser workflows were exercised before the dependency upgrades; the subsequent automated regression suite passed.

### Manual integration evidence

The local browser walkthrough covered customer and freelancer login, request creation with a photo, matching requests, offer submission and acceptance, sequential repair progress, successful completion, customer review, notifications, administrator dashboards, category creation/deactivation, report submission/resolution, and new customer registration and activation. The report walkthrough did not establish a successful new evidence-file upload. Freelancer registration, suspension/session revocation, unrepairable outcomes and cross-account access checks remain outside the confirmed browser walkthrough.

[Testing evidence index](docs/testing/phase5/README.md) · [Build evidence](docs/testing/phase5/build-output.txt)

| Workflow | Screenshot evidence |
| --- | --- |
| Customer request | [Request posted](docs/testing/phase5/screenshots/04-request-posted.webp) |
| Freelancer offer | [Offer submitted](docs/testing/phase5/screenshots/07-offer-sent.webp) |
| Customer acceptance | [Offer accepted](docs/testing/phase5/screenshots/09-offer-accepted.webp) |
| Repair progress | [Ready for pickup](docs/testing/phase5/screenshots/11-ready-for-pickup.webp) |
| Administration | [Dashboard](docs/testing/phase5/screenshots/13-admin-dashboard.webp) |
| Review | [Completed repair and review](docs/testing/phase5/screenshots/17-repair-completed-review.webp) |
| Moderation | [Report resolved](docs/testing/phase5/screenshots/18-report-resolved.webp) |
| Account activation | [Activation](docs/testing/phase5/screenshots/19-account-activated.webp) |

## 12. Troubleshooting

| Symptom | Action |
| --- | --- |
| Port 3000 or 5001 already in use | Stop the previous development server; inspect listeners with `lsof -nP -iTCP:3000 -sTCP:LISTEN` or the corresponding 5001 command |
| ECONNREFUSED 127.0.0.1:27017 | Start local MongoDB and verify connectivity |
| API health returns 503 | Check MongoDB connection and environment settings |
| Login rejected | Check the actual account password, activation and suspension status |
| CSRF or CORS rejection | Use the configured frontend origin exactly |
| Activation email missing | Verify email mode and local Mailpit/SMTP availability |
| Old image missing | Upload storage is local and excluded from source archives |
| npm audit warnings | Review affected packages; do not blindly use `npm audit fix --force` |

## 13. Team collaboration

**Team 17:** Norah Al Diri, Lama Alothman and Joud Alqarni.

Phase 5 was developed collaboratively. Integration responsibilities were distributed through feature branches and reviewed pull requests. The allocation below describes Git integration responsibilities rather than exclusive authorship of every line.

| Member | Integration responsibility |
| --- | --- |
| Lama | Foundation, authentication, registration, database setup, tests, documentation and final integration |
| Norah | Request/category APIs, photo uploads, customer and freelancer interfaces, offers and reviews |
| Joud | Repair workflows, administration, reports, notifications and security middleware |

```mermaid
flowchart LR
    D[develop: Phase 4 base] --> S[phase5/staging]
    L[Lama feature branches] --> S
    N[Norah feature branches] --> S
    J[Joud feature branches] --> S
    S -->|Final integration and tests| V[develop]
    V -->|Approved release PR| M[main]
```

Each member stages only assigned files, reviews changes, creates meaningful commits, pushes feature branches and opens pull requests against `phase5/staging`. The final integration is merged after dependent features. The intended release path is staging to develop, then develop to main after verification and approval. Intermediate branches may not be runnable until shared dependencies are integrated.

### Phase 5 contribution traceability

| Member | Merged feature PRs | Scope |
| --- | --- | --- |
| Norah | #35–#42 | Request/category models, request API, uploads, customer UI, request details, freelancer API/UI and offers |
| Joud | #43–#50 | Repair API/UI, admin API/UI, reports API/UI, notifications and security middleware |
| Lama | #51–#59 | Foundation, authentication models/API/client, registration, documentation, database scripts/tests, integration and dependency remediation |

The integrated source was verified at staging commit `7471010`. Individual AI assistance and artifact references are recorded in [AI_USAGE.md](AI_USAGE.md). Merge authorship and feature authorship are distinct.

## 14. Limitations and future work

- Notifications use polling, not WebSockets; other dashboard data may require a refresh after another user's action.
- Local upload storage is not shared across machines or deployment instances.
- Some security controls have source-level review but still require direct API verification.
- Multi-document workflow concurrency, comprehensive accessibility, performance and production deployment have not been fully verified.
- Dependency audits reported zero findings after PR #59; ongoing advisory monitoring and broader application security testing remain necessary.
- The application records responsible outcomes; it does not arrange physical recycling or donation logistics.

Future improvements include real-time updates, shared object storage, broader end-to-end tests, stronger concurrency guarantees and deployment hardening.

## 15. Documentation and AI disclosure

- [Phase 4 archived README](docs/README-Phase4.md) — original frontend prototype documentation.
- [AI usage disclosure](AI_USAGE.md) — assistance, validation and team responsibilities for both phases. The shared Phase 5 ChatGPT conversation and original/final artifacts are separate Blackboard evidence deliverables.

AI assistance, including ChatGPT GPT-6.2, supported implementation guidance, debugging, integration, testing and documentation. The team remains responsible for reviewing, validating and understanding the submitted code.

Never include private `.env` files, credentials, `node_modules`, build artifacts or private uploads in the submitted source archive. Preserve dependency lock files and the environment template.

## 16. Detailed implementation guide

This section is a developer reference for the integrated source snapshot. It describes implementation responsibilities, not a claim that each path has passed an independent end-to-end test.

### Frontend data flow

```mermaid
sequenceDiagram
    participant P as Route component
    participant H as Query hook
    participant A as API client
    participant S as Express service
    participant D as MongoDB
    P->>H: Request role-specific data
    H->>A: Fetch with session credentials
    A->>S: HTTP request
    S->>D: Validate and query owned resources
    D-->>S: Documents
    S-->>A: Sanitized JSON
    A-->>H: Parsed result
    H-->>P: Render loading, error or data
```

| Module | Responsibility |
| --- | --- |
| `src/context/AuthContext.jsx` | Session hydration and authentication state |
| `src/lib/api.js` | Shared HTTP transport and error handling |
| `src/lib/authApi.js` | Account-related API calls |
| `src/lib/sallihhaApi.js` | Domain API calls across workspaces |
| `src/routes/__root.jsx` | Application providers and root rendering |
| `src/components/layout/AppShell.jsx` | Shared role navigation and workspace layout |
| `src/components/ReportDialog.jsx` | Report form and evidence submission |
| `src/components/NotificationBell.jsx` | Notification menu and read actions |
| `src/components/ProgressTracker.jsx` | Visual repair progress |
| `src/components/ConfirmDialog.jsx` | Confirmation of consequential actions |
| `src/hooks/useCustomerData.js` | Customer workspace queries |
| `src/hooks/useRequestDetails.js` | Request details and related actions |
| `src/hooks/useFreelancerData.js` | Freelancer workspace data and mutations |
| `src/hooks/useAdminData.js` | Administrative dashboard and user data |
| `src/hooks/useAdminCategories.js` | Category management |
| `src/hooks/useAdminFreelancers.js` | Freelancer inspection |
| `src/hooks/useAdminReports.js` | Moderation queries and actions |
| `src/hooks/useNotifications.js` | Notification polling and read-state updates |

### Backend service contracts

Controllers translate HTTP input into service calls. Services enforce domain rules and use Mongoose models. Validators and middleware reject invalid input before business operations where applicable. The following function inventory is extracted from the source files; function names are not public HTTP endpoints.

#### `adminService.js`

Source: [`server/services/adminService.js`](server/services/adminService.js).

- `getAdminUsers()`
- `getAdminUser()`
- `setUserStatus()`
- `getAdminCategories()`
- `addCategory()`
- `updateCategory()`
- `removeCategory()`
- `getAdminReports()`
- `getAdminReport()`
- `markReportReviewed()`
- `resolveReport()`
- `getAdminFreelancers()`
- `getAdminFreelancer()`
- `getAdminDashboard()`

#### `auditService.js`

Source: [`server/services/auditService.js`](server/services/auditService.js).

- `sanitizeAuditLog()`
- `createAuditLog()`
- `getAuditLogs()`

#### `authService.js`

Source: [`server/services/authService.js`](server/services/authService.js).

- `sanitizeUser()`
- `registerUser()`
- `activateAccount()`
- `resendActivation()`
- `loginUser()`
- `logoutUser()`

#### `categoryService.js`

Source: [`server/services/categoryService.js`](server/services/categoryService.js).

- `sanitizeCategory()`
- `getActiveCategories()`

#### `emailService.js`

Source: [`server/services/emailService.js`](server/services/emailService.js).

- `verifyEmailConnection()`
- `sendEmail()`
- `sendActivationEmail()`

#### `freelancerService.js`

Source: [`server/services/freelancerService.js`](server/services/freelancerService.js).

- `getRelevantRequests()`
- `getRelevantRequest()`
- `getAssignedRepairs()`
- `getAssignedRepair()`
- `getOwnProfile()`
- `updateOwnProfile()`
- `getPublicFreelancerProfile()`

#### `notificationService.js`

Source: [`server/services/notificationService.js`](server/services/notificationService.js).

- `sanitizeNotification()`
- `createNotification()`
- `notifySafely()`
- `getUserNotifications()`
- `markNotificationRead()`
- `markAllNotificationsRead()`

#### `offerService.js`

Source: [`server/services/offerService.js`](server/services/offerService.js).

- `sanitizeOffer()`
- `createOffer()`
- `getFreelancerOffers()`
- `withdrawOffer()`
- `getCustomerRequestOffers()`
- `acceptOffer()`
- `rejectOffer()`

#### `repairService.js`

Source: [`server/services/repairService.js`](server/services/repairService.js).

- `advanceRepairStage()`
- `completeRepair()`
- `markUnrepairable()`
- `chooseCustomerOutcome()`

#### `reportService.js`

Source: [`server/services/reportService.js`](server/services/reportService.js).

- `sanitizeReport()`
- `createReport()`
- `getUserReports()`
- `getReportEvidence()`

#### `requestService.js`

Source: [`server/services/requestService.js`](server/services/requestService.js).

- `sanitizeRequest()`
- `createRepairRequest()`
- `getCustomerRequests()`
- `getCustomerRequest()`
- `getRequestPhoto()`

#### `reviewService.js`

Source: [`server/services/reviewService.js`](server/services/reviewService.js).

- `sanitizeReview()`
- `createReview()`
- `getRequestReview()`
- `getFreelancerReviews()`

## 17. Database field reference

The tables below list the declared top-level schema fields. Mongoose also supplies document identifiers and, where enabled, timestamps. Required flags and defaults are schema-level rules; service-level checks can impose additional restrictions.

### ActivationToken

Source: [`server/models/ActivationToken.js`](server/models/ActivationToken.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `userId` | `ObjectId` | required = true; unique = true; ref = "User" |
| `tokenHash` | `String` | required = true; unique = true; select = false |
| `expiresAt` | `Date` | required = true |
| `usedAt` | `Date` | default = null |

### AuditLog

Source: [`server/models/AuditLog.js`](server/models/AuditLog.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `actorId` | `ObjectId` | required = true; ref = "User" |
| `action` | `String` | required = true; maxlength = 500 |
| `targetType` | `String` | required = true; enumerated values |
| `targetId` | `ObjectId` | required = true |
| `at` | `Date` | default = Date.now |

### Category

Source: [`server/models/Category.js`](server/models/Category.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `name` | `String` | required = true; maxlength = 40 |
| `active` | `Boolean` | default = true |

### Notification

Source: [`server/models/Notification.js`](server/models/Notification.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `userId` | `ObjectId` | required = true; ref = "User" |
| `type` | `String` | required = true; enumerated values |
| `message` | `String` | required = true; maxlength = 500 |
| `requestId` | `ObjectId` | default = null; ref = "RepairRequest" |
| `read` | `Boolean` | default = false |
| `readAt` | `Date` | default = null |

### Offer

Source: [`server/models/Offer.js`](server/models/Offer.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `requestId` | `ObjectId` | required = true; ref = "RepairRequest" |
| `freelancerId` | `ObjectId` | required = true; ref = "User" |
| `price` | `Number` | required = true; min = 0.01; max = 100000 |
| `note` | `String` | maxlength = 500; default = "" |
| `status` | `String` | default = "Pending"; enumerated values |

### RepairRequest

Source: [`server/models/RepairRequest.js`](server/models/RepairRequest.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `customerId` | `ObjectId` | required = true; ref = "User" |
| `categoryId` | `ObjectId` | required = true; ref = "Category" |
| `title` | `String` | required = true; maxlength = 80 |
| `deviceModel` | `String` | maxlength = 60; default = "" |
| `description` | `String` | required = true; minlength = 20; maxlength = 1000 |
| `photos` | `Array` | required = true; custom validation |
| `status` | `String` | default = "Awaiting Offers"; enumerated values |
| `stage` | `String` | default = null; enumerated values |
| `assignedFreelancerId` | `ObjectId` | default = null; ref = "User" |
| `acceptedOfferId` | `ObjectId` | default = null; ref = "Offer" |
| `outcome` | `String` | default = null; enumerated values |
| `history` | `Array` | default = [] |
| `closedAt` | `Date` | default = null |
| `removed` | `Boolean` | default = false |

### Report

Source: [`server/models/Report.js`](server/models/Report.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `reporterId` | `ObjectId` | required = true; ref = "User" |
| `targetType` | `String` | required = true; enumerated values |
| `targetId` | `ObjectId` | required = true |
| `reason` | `String` | required = true; enumerated values |
| `description` | `String` | required = true; minlength = 10; maxlength = 1000 |
| `evidence` | `Array` | default = []; custom validation |
| `status` | `String` | default = "Open"; enumerated values |
| `moderationAction` | `String` | default = null; enumerated values |
| `decision` | `String` | maxlength = 500; default = "" |
| `decisionNote` | `String` | maxlength = 1000; default = "" |
| `decidedBy` | `ObjectId` | default = null; ref = "User" |
| `decidedAt` | `Date` | default = null |

### Review

Source: [`server/models/Review.js`](server/models/Review.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `requestId` | `ObjectId` | required = true; unique = true; ref = "RepairRequest" |
| `customerId` | `ObjectId` | required = true; ref = "User" |
| `freelancerId` | `ObjectId` | required = true; ref = "User" |
| `rating` | `Number` | required = true; min = 1; max = 5; custom validation |
| `text` | `String` | maxlength = 500; default = "" |

### Session

Source: [`server/models/Session.js`](server/models/Session.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `userId` | `ObjectId` | required = true; ref = "User" |
| `tokenHash` | `String` | required = true; unique = true; select = false |
| `lastActivity` | `Date` | required = true; default = Date.now |
| `expiresAt` | `Date` | required = true |
| `absoluteExpiresAt` | `Date` | required = true |

### User

Source: [`server/models/User.js`](server/models/User.js).

| Field | Declared type | Selected constraints |
| --- | --- | --- |
| `name` | `String` | required = true; maxlength = 100 |
| `email` | `String` | required = true; unique = true |
| `phone` | `String` | required = true |
| `passwordHash` | `String` | required = true; select = false |
| `role` | `String` | required = true; enumerated values |
| `status` | `String` | default = "Pending Activation"; enumerated values |
| `categoryIds` | `Array` | default = []; ref = "Category"; custom validation |
| `bio` | `String` | maxlength = 400; default = "" |
| `city` | `String` | maxlength = 100; default = "" |
| `joinedAt` | `Date` | default = Date.now |

### State and integrity rules

| Entity | Allowed values / constraint |
| --- | --- |
| User role | customer, freelancer, admin |
| User status | Pending Activation, Active, Suspended |
| Request status | Awaiting Offers, In Progress, Awaiting Customer Decision, Closed |
| Repair stage | Diagnosis Confirmed, In Repair, Ready for Pickup |
| Offer status | Pending, Accepted, Rejected, Not Selected, Withdrawn |
| Final outcome | Completed, Returned to Customer, Donated, Reused for Parts, Recycled |
| Report status | Open, Reviewed, Resolved |
| Moderation action | dismiss, remove-content, suspend-account |
| Offer price | SAR 0.01–100,000, rounded to two decimal places |
| Review rating | Integer 1–5; one review per request |

## 18. API usage examples and operational workflows

Examples are illustrative, using placeholder identifiers and local development accounts. They are not captured production responses. Replace placeholders locally; never commit session cookies or passwords.

### Authentication and session lifecycle

```mermaid
sequenceDiagram
    participant U as User
    participant A as Auth API
    participant M as MongoDB
    participant E as Email service
    U->>A: Register
    A->>M: Store account and activation token hash
    A->>E: Send activation link
    U->>A: Activate with token
    A->>M: Update account status
    U->>A: Login
    A->>M: Validate credentials and create session
    A-->>U: HTTP-only session cookie
    U->>A: Logout
    A->>M: Remove session
```

For local testing, use a cookie jar stored outside the repository. The login endpoint accepts an email and password. The activation endpoint accepts a token. A resend request accepts an email. A successful resend response does not establish whether an account exists.

```bash
curl -i http://localhost:5001/api/health
curl -i http://localhost:5001/api/auth/me
```

Without a session, the second request should be rejected. Use the browser login flow to establish a session for interactive tests.

### Domain request bodies

The following examples show JSON bodies for selected endpoints. Send them with `Content-Type: application/json`, a valid session, and the configured frontend origin for mutations.

| Method and endpoint | Example body | Expected effect on valid input |
| --- | --- | --- |
| POST `/auth/activate` | `{"token":"<activation-token>"}` | Activate eligible account |
| POST `/auth/resend-activation` | `{"email":"customer@example.test"}` | Request another activation email |
| POST `/freelancer/requests/:id/offers` | `{"price":280,"note":"Screen replacement"}` | Create pending offer |
| PATCH `/offers/:id/accept` | No domain fields | Assign freelancer and start repair |
| PATCH `/offers/:id/reject` | No domain fields | Reject pending offer |
| PATCH `/freelancer/repairs/:id/stage` | `{"stage":"In Repair","note":"Parts received"}` | Advance eligible repair |
| PATCH `/requests/:id/outcome` | `{"outcome":"Recycled"}` | Record customer decision |
| POST `/requests/:id/review` | `{"rating":5,"text":"Good service"}` | Record eligible review |
| PATCH `/notifications/:id/read` | No domain fields | Mark owned notification read |
| PATCH `/admin/users/:id/status` | `{"status":"Suspended"}` | Suspend eligible account |

### Multipart upload contract

Repair request creation uses multipart form data, including category, title, optional model, description and photo files. Reports use multipart form data when attaching evidence. Do not encode uploaded files as JSON or manually set a multipart boundary when using browser FormData.

| Upload | Maximum count | Per-file limit | Accepted formats |
| --- | ---: | ---: | --- |
| Repair photos | 4 (minimum 1) | 5 MiB | JPEG, PNG, WebP |
| Report evidence | 1 (optional) | 5 MiB | JPEG, PNG, WebP, PDF |

### Complete HTTP request and response examples

The examples below follow the route handlers, validators and response serializers. Identifiers, timestamps and account details are illustrative. JSON examples labeled as excerpts omit unrelated fields. Use a separate cookie jar for each role; never share or commit it.

#### Public category lookup — HTTP 200

```bash
curl -i http://localhost:5001/api/categories
```

```json
{"success":true,"data":{"categories":[{"id":"507f1f77bcf86cd799439011","name":"Laptops","active":true}]}}
```

#### Register a customer — HTTP 201

`POST /api/auth/register` with JSON and `Origin: http://localhost:3000`:

```json
{"name":"Example Customer","email":"customer@example.test","phone":"0500000000","role":"customer","password":"<local-password>","confirmPassword":"<local-password>"}
```

Replace both password placeholders with the same valid local password. Freelancer registration additionally requires `categoryIds`, an array of active category identifiers.

Response excerpt when email delivery succeeds:

```json
{"success":true,"message":"Account created successfully. Please check your email to activate your account.","data":{"user":{"id":"507f1f77bcf86cd799439012","role":"customer","status":"Pending Activation"},"emailSent":true}}
```

If mail delivery fails, the account may still be created with `emailSent: false`. Activation and resend are separate operations.

#### Login — HTTP 200

`POST /api/auth/login` with JSON and the configured Origin:

```json
{"email":"customer@sallihha.sa","password":"<local-seed-password>"}
```

Response excerpt:

```json
{"success":true,"message":"Login successful.","data":{"user":{"id":"507f1f77bcf86cd799439012","role":"customer","status":"Active"},"session":{"expiresAt":"2026-12-01T10:30:00.000Z","absoluteExpiresAt":"2026-12-02T10:00:00.000Z"}}}
```

The response also sets the HTTP-only `sallihha_session` cookie. For command-line testing, save the cookie with curl's `-c` option and send it with `-b` on subsequent requests. Store the login JSON and cookie jar outside the repository with restricted permissions.

```bash
curl -i -c "$HOME/sallihha-customer.cookies" \
  -H 'Origin: http://localhost:3000' \
  -H 'Content-Type: application/json' \
  --data-binary @"$HOME/sallihha-login.json" \
  http://localhost:5001/api/auth/login
```

#### Create a repair request — HTTP 201

Use an actual active category ID and a local image path:

```bash
curl -i -b "$HOME/sallihha-customer.cookies" \
  -H 'Origin: http://localhost:3000' \
  -F 'categoryId=507f1f77bcf86cd799439011' \
  -F 'title=Cracked screen' \
  -F 'deviceModel=Example laptop' \
  -F 'description=The display is cracked and needs replacement.' \
  -F 'photos=@/path/to/device.jpg' \
  http://localhost:5001/api/requests
```

Response excerpt:

```json
{"success":true,"message":"Repair request posted successfully.","data":{"request":{"id":"507f1f77bcf86cd799439013","title":"Cracked screen","status":"Awaiting Offers","stage":null,"assignedFreelancerId":null,"acceptedOfferId":null}}}
```

The full request also includes protected photo URLs, ownership identifiers, history and timestamps.

#### Submit an offer — HTTP 201

`POST /api/freelancer/requests/507f1f77bcf86cd799439013/offers` with a matching freelancer session and JSON:

```json
{"price":233,"note":"Screen replacement"}
```

Response excerpt:

```json
{"success":true,"message":"Offer submitted successfully.","data":{"offer":{"id":"507f1f77bcf86cd799439014","requestId":"507f1f77bcf86cd799439013","price":233,"note":"Screen replacement","status":"Pending"}}}
```

#### Submit a review — HTTP 201

`POST /api/requests/507f1f77bcf86cd799439013/review` with the owning customer's session after completion:

```json
{"rating":5,"text":"Excellent repair service."}
```

Response excerpt:

```json
{"success":true,"message":"Review submitted successfully.","data":{"review":{"requestId":"507f1f77bcf86cd799439013","rating":5,"text":"Excellent repair service."}}}
```

#### Submit a report — HTTP 201

`POST /api/reports` accepts multipart fields `targetType`, `targetId`, `reason`, `description` and optional file `evidence`. A valid example uses target type `offer`, an existing offer ID, reason `Other`, and a description of at least 10 characters.

Response excerpt:

```json
{"success":true,"message":"Report submitted successfully.","data":{"report":{"targetType":"offer","targetId":"507f1f77bcf86cd799439014","reason":"Other","status":"Open","evidence":[]}}}
```

#### Error responses

`GET /api/auth/me` without a session — HTTP 401:

```json
{"success":false,"error":{"code":"AUTHENTICATION_REQUIRED","message":"Authentication is required."}}
```

`POST /api/requests` with an otherwise valid customer session and a description shorter than 20 characters — HTTP 400, assuming other fields and upload are valid:

```json
{"success":false,"error":{"code":"VALIDATION_ERROR","message":"Please check the submitted data.","fields":{"description":"Describe the problem in at least 20 characters."}}}
```

Protected photo and report-evidence endpoints return file content rather than a JSON success envelope. Logout and resend return a success message without a `data` object.

### Notification event reference

- `NEW_OFFER`
- `OFFER_ACCEPTED`
- `OFFER_REJECTED`
- `PROGRESS_UPDATED`
- `REPAIR_COMPLETED`
- `REPAIR_UNREPAIRABLE`
- `OUTCOME_RECORDED`
- `REPORT_RESOLVED`
- `ACCOUNT_STATUS_CHANGED`

### Measurable non-functional controls

| Area | Implemented criterion | Verification scope |
| --- | --- | --- |
| Session inactivity | 30 minutes | Configuration; elapsed-time browser test not recorded |
| Maximum session duration | 24 hours | Configuration |
| Activation expiry | 24 hours | Configuration; successful activation observed |
| Password hashing | bcrypt cost 12 | Source configuration |
| Repair uploads | 1–4 images, maximum 5 MiB each | Valid upload observed; all boundary cases not verified |
| Report evidence | At most one file, maximum 5 MiB | Source configuration |
| Notifications | Poll every 15 seconds | Notification delivery observed; latency not benchmarked |
| Authorization | Server-side role checks | 9 automated middleware tests passed |
| Database integrity | Unique accepted offer and one review per request | Model tests passed |
| Performance and accessibility | No measured load or WCAG conformance result | Not established |

### Security configuration reference

| Control | Configured value |
| --- | --- |
| bcrypt rounds | 12 |
| Password minimum | 8 characters |
| Password maximum | 72 bytes |
| Session inactivity | 30 minutes |
| Absolute session lifetime | 24 hours |
| Activation token lifetime | 24 hours |
| Random token length | 32 bytes |
| Session cookie | `sallihha_session` |
| Cookie flags | HttpOnly, SameSite Strict, Secure in production |
| Login rate limit | 10 per 15 minutes |
| Registration rate limit | 10 per hour |
| Activation rate limit | 20 per 15 minutes |
| Resend rate limit | 5 per 15 minutes |

## 19. Automated test inventory

The frontend suite includes legacy domain-rule tests and a route-matching test; these do not exercise every live REST endpoint. Backend authorization tests exercise role middleware, while model tests connect to a dedicated local MongoDB database. The inventory below is derived from the test source, not a new test run.

### `server/tests/authorization.test.js`

1. Unauthenticated users are rejected
2. Admin can access admin routes
3. Customer cannot access admin routes
4. Freelancer cannot access admin routes
5. Customer can access customer routes
6. Freelancer cannot access customer routes
7. Freelancer can access freelancer routes
8. Customer cannot access freelancer routes
9. Multiple allowed roles are supported

### `server/tests/models.test.js`

1. Category rejects an empty name
2. Category names are case-insensitively unique
3. User rejects an invalid email
4. Freelancer requires at least one category
5. Duplicate user emails are rejected
6. Repair request requires a valid description
7. Repair request requires at least one photo
8. Offer rejects a negative price
9. Duplicate pending offers are rejected
10. Rejected offers can be resubmitted
11. Only one accepted offer per request is allowed
12. Review rejects ratings outside 1 to 5
13. Only one review per repair is allowed
14. Report rejects an invalid reason

### `src/test/app-routing.test.jsx`

1. matches a page for / instead of falling back to not found

### `src/test/auth.test.js`

Includes a parameterized role test for customer, freelancer and admin.

1. rejects incorrect credentials
2. requires email and password
3. blocks suspended accounts
4. blocks accounts pending activation
5. provides the inactive error field
6. accepts case-insensitive email addresses

### `src/test/sallihha.test.js`

1. detects roles and blocks suspended or inactive accounts
2. accepts one offer and marks competing offers Not Selected
3. prevents accepting another offer on an assigned request
4. rejects a pending offer without closing the request
5. allows resubmission after a rejected offer
6. prevents duplicate pending offers
7. shows freelancers only matching available requests
8. enforces sequential repair stages
9. requires Ready for Pickup before completing repair
10. requires customer decision for unrepairable devices
11. allows reviews only for completed repairs
12. creates a review for an eligible completed repair
13. rejects invalid review ratings
14. allows admin to suspend a user and records audit
15. records category creation in audit log
16. allows admin to dismiss a report
17. rejects unknown moderation actions
18. prevents non-admin users from moderating reports

## 20. Final acceptance checklist

Use a dedicated development database and new test accounts or approved seed accounts. Record the commit hash, date, tester, expected result and actual result. Checked items represent recorded project-level verification; unchecked items are not established by the available evidence. Browser checks were performed before the dependency upgrades, and automated regression checks were repeated afterward.

### Accounts

- [x] Register and activate a customer
- [ ] Register and activate a freelancer
- [ ] Reject invalid credentials
- [ ] Verify logout and protected-route behavior
- [ ] Verify suspended account cannot continue using an existing session

### Customer and freelancer

- [x] Create a new request with valid photos
- [ ] Reject invalid or oversized uploads
- [x] Verify matching categories
- [ ] Submit and withdraw an offer
- [x] Accept an eligible pending offer
- [ ] Reject a withdrawn offer via direct API
- [x] Advance repair stages in sequence
- [x] Complete a repair and submit one review
- [ ] Record an unrepairable outcome

### Administration and notifications

- [ ] Filter dashboard data
- [ ] Suspend and reactivate an account
- [x] Create and deactivate a category
- [ ] Verify category rename and deletion
- [ ] Submit a report with evidence
- [x] Review and resolve a report
- [ ] Verify audit record
- [ ] Verify notification read state persists
- [ ] Reject cross-account notification modification

### Release

- [ ] Compare merged source against approved integration archive
- [x] Review dependency audit findings
- [x] Run client and SSR build
- [x] Run all 51 automated tests
- [x] Check tracked paths for private environment files, uploads and generated dependencies
- [ ] Independently scan the complete Git history for secrets
- [ ] Review README and AI usage disclosure
- [ ] Approve final release pull request

## 21. Source file map

<details>
<summary>Expand source inventory</summary>

The paths below are from the approved Phase 5 archive. Generated route files may be excluded by repository policy. Local environment files, dependency folders and uploads are intentionally omitted.

```text
server/.env.example
server/app.js
server/config/auth.js
server/config/cookie.js
server/config/db.js
server/config/evidence.js
server/config/upload.js
server/controllers/adminController.js
server/controllers/authController.js
server/controllers/categoryController.js
server/controllers/freelancerController.js
server/controllers/notificationController.js
server/controllers/offerController.js
server/controllers/repairController.js
server/controllers/reportController.js
server/controllers/requestController.js
server/controllers/reviewController.js
server/index.js
server/middleware/authenticate.js
server/middleware/authorize.js
server/middleware/csrfProtection.js
server/middleware/errorHandler.js
server/middleware/notFound.js
server/middleware/rateLimiter.js
server/middleware/uploadEvidence.js
server/middleware/uploadPhotos.js
server/models/ActivationToken.js
server/models/AuditLog.js
server/models/Category.js
server/models/Notification.js
server/models/Offer.js
server/models/RepairRequest.js
server/models/Report.js
server/models/Review.js
server/models/Session.js
server/models/User.js
server/package-lock.json
server/package.json
server/routes/adminRoutes.js
server/routes/authRoutes.js
server/routes/categoryRoutes.js
server/routes/freelancerRoutes.js
server/routes/notificationRoutes.js
server/routes/offerRoutes.js
server/routes/reportRoutes.js
server/routes/requestRoutes.js
server/routes/reviewRoutes.js
server/scripts/init-db.js
server/scripts/seed.js
server/services/adminService.js
server/services/auditService.js
server/services/authService.js
server/services/categoryService.js
server/services/emailService.js
server/services/freelancerService.js
server/services/notificationService.js
server/services/offerService.js
server/services/repairService.js
server/services/reportService.js
server/services/requestService.js
server/services/reviewService.js
server/tests/authorization.test.js
server/tests/models.test.js
server/utils/AppError.js
server/utils/evidenceStorage.js
server/utils/password.js
server/utils/photoStorage.js
server/utils/token.js
server/validators/adminValidator.js
server/validators/authValidator.js
server/validators/offerValidator.js
server/validators/profileValidator.js
server/validators/repairValidator.js
server/validators/reportValidator.js
server/validators/requestValidator.js
server/validators/reviewValidator.js
src/assets/logo.png
src/components/ConfirmDialog.jsx
src/components/NotificationBell.jsx
src/components/ProgressTracker.jsx
src/components/ReportDialog.jsx
src/components/layout/AppShell.jsx
src/components/layout/AuthLayout.jsx
src/components/layout/SiteFooter.jsx
src/components/shared.jsx
src/components/ui/alert-dialog.jsx
src/components/ui/button.jsx
src/components/ui/checkbox.jsx
src/components/ui/dialog.jsx
src/components/ui/dropdown-menu.jsx
src/components/ui/input.jsx
src/components/ui/label.jsx
src/components/ui/radio-group.jsx
src/components/ui/select.jsx
src/components/ui/separator.jsx
src/components/ui/sheet.jsx
src/components/ui/skeleton.jsx
src/components/ui/tabs.jsx
src/components/ui/textarea.jsx
src/components/ui/toggle.jsx
src/components/ui/tooltip.jsx
src/context/AuthContext.jsx
src/data/seed.js
src/hooks/useAdminCategories.js
src/hooks/useAdminData.js
src/hooks/useAdminFreelancers.js
src/hooks/useAdminReports.js
src/hooks/useCustomerData.js
src/hooks/useFreelancerData.js
src/hooks/useNotifications.js
src/hooks/useRequestDetails.js
src/lib/api.js
src/lib/authApi.js
src/lib/error-capture.js
src/lib/error-page.js
src/lib/head.js
src/lib/sallihha.js
src/lib/sallihhaApi.js
src/lib/utils.js
src/routeTree.gen.ts
src/router.jsx
src/routes/__root.jsx
src/routes/activate.jsx
src/routes/admin.categories.jsx
src/routes/admin.freelancers.jsx
src/routes/admin.index.jsx
src/routes/admin.jsx
src/routes/admin.reports.jsx
src/routes/admin.users.jsx
src/routes/customer.freelancers.$id.jsx
src/routes/customer.history.jsx
src/routes/customer.index.jsx
src/routes/customer.jsx
src/routes/customer.requests.$id.jsx
src/routes/customer.requests.index.jsx
src/routes/customer.requests.new.jsx
src/routes/demo.jsx
src/routes/freelancer.index.jsx
src/routes/freelancer.jsx
src/routes/freelancer.offers.jsx
src/routes/freelancer.profile.jsx
src/routes/freelancer.repairs.$id.jsx
src/routes/freelancer.repairs.index.jsx
src/routes/freelancer.requests.$id.jsx
src/routes/freelancer.requests.index.jsx
src/routes/index.jsx
src/routes/login.jsx
src/routes/signup.jsx
src/server.js
src/start.js
src/styles.css
src/test/app-routing.test.jsx
src/test/auth.test.js
src/test/sallihha.test.js
```

</details>

---

**Sallihha · SWE 363 · Team 17**
Repair with transparency. Choose responsible outcomes.
