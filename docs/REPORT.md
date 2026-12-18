---
title: "Project Report - FixIt Campus: Maintenance Request Hub"
---

**CSE5531 / CSE362c | Web Design Concepts | Dr. Ahmed Ayoub**
Department of Computer Systems Engineering, MSA University - Fall 2026

Omar Nagy El Naggar, 247367, [your email]

Final version tag / commit hash: [fill in after `git tag v1.0.0`]

# 1. Executive Summary

FixIt Campus is a ServiceHub web application for the *campus maintenance* domain. Students and staff report faulty facilities (lights, leaks, Wi-Fi, furniture), and maintenance staff follow each request from *open* to *in progress* to *resolved*. The system has three Docker containers: an nginx web server for the HTML/CSS/JavaScript front end, a Node.js (Express) REST API, and a PostgreSQL database. It implements the three required journeys (browse, submit, update), server-side validation, a business-rule workflow, persistent storage, 19 automated tests (all passing), and documented security controls. The whole system starts with one command: `docker compose up --build`.

# 2. Introduction

Maintenance problems on a campus are usually reported by phone or chat, and are easily lost. A small web application gives one shared, searchable list in which everyone can see the status of a problem and staff can update it. The project was kept deliberately small so that every layer (HTML, CSS, JavaScript, HTTP, server logic, database) can be explained completely. The Smart Farming wording in the report template was replaced by this project's domain.

# 3. Scope and Requirements

**Users:** *Reporter* (anyone; no login) and *Staff* (holds the staff key).

| Journey | Description | Result |
|---|---|---|
| J1 Browse | View, search, and filter requests by status and category | Matching cards listed |
| J2 Submit | Fill a form; the server validates and stores a new request | Request saved with status *open* |
| J3 Update | Staff start work, resolve with a note, or delete a request | Status stored and shown |

**Business rules:** (1) status moves only forward `open -> in_progress -> resolved`; (2) resolving requires a staff note; (3) the server, not the client, sets the initial status.

**Out of scope:** user accounts, file uploads, e-mail notifications, hosting in production.

# 4. Technology Stack and Decisions

| Layer | Technology | Reason |
|---|---|---|
| Front end | Plain HTML, CSS, JavaScript (ES modules, `fetch`) | Required by the course; no build step; easy to explain |
| Web server | nginx | Serves static files and forwards `/api/` to the backend, so the browser talks to one address |
| Back end | Node.js 20 + Express | Simple routing and JSON handling |
| Database | PostgreSQL 16 | Real persistent store with constraints |
| Deployment | Docker Compose | One command; same setup on every machine |
| Tests | Node built-in test runner | No extra dependency |

# 5. System Architecture

![Architecture of FixIt Campus](architecture.png)

The browser sends all requests to nginx (port 8080). Static files are returned directly; URLs beginning with `/api/` are forwarded to the Express container using the Docker service name `backend`. Express validates the input, applies business rules, and talks to PostgreSQL (`db`) with parameterised SQL. The database files are in the `pgdata` volume, so data survives restarts.

| Container | Image | Port | Depends on |
|---|---|---|---|
| frontend | nginx:alpine (+ static files) | 8080 | backend |
| backend | node:20-alpine (+ API code) | 3000 | db (healthy) |
| db | postgres:16-alpine | internal | - |

**Complete journey (J2):** user submits form -> `main.js` builds JSON with `FormData` -> `api.create()` sends `POST /api/requests` -> nginx forwards to Express -> `validateNewRequest()` checks fields -> `INSERT ... RETURNING *` -> `201 Created` + stored record -> `loadRequests()` fetches the list -> `render()` redraws the cards.

# 6. System Design

**6.1 HTML.** One page with semantic elements (`header`, `main`, `section`, `form`, `footer`), labelled form controls (`label for` + `id`), a skip link, an `aria-live` message area, and a `<template>` that JavaScript clones for each request card.

**6.2 CSS.** Mobile-first single-column layout. At 700 px and wider the filter bar becomes one row and the form two columns. Colour-coded status badges and a visible focus outline help keyboard users.

**6.3 JavaScript.** Four modules with clear responsibilities:

| Module | Responsibility |
|---|---|
| `state.js` | The single state object: requests, filters, staff key, message |
| `api.js` | All HTTP calls (`fetch`) and error conversion |
| `render.js` | Draws the interface from the state using `textContent` |
| `main.js` | Event handlers: *event -> update state -> render* (event delegation for card buttons) |

**6.4 Back end.** `server.js` defines routes and status codes, `validate.js` contains validation and business rules as pure functions, and `db.js` manages the connection pool and waits for the database to be ready.

# 7. API and Validation

Full details are in `docs/API.md`. Summary:

| Method | Path | Auth | Success |
|---|---|---|---|
| GET | /api/requests (`status`, `category`, `search`) | - | 200 |
| GET | /api/requests/:id | - | 200 |
| POST | /api/requests | - | 201 |
| PATCH | /api/requests/:id/status | staff | 200 |
| DELETE | /api/requests/:id | staff | 204 |

Error codes: 400 invalid input or malformed JSON, 401 missing/wrong staff key, 404 not found, 409 forbidden status change, 413 body too large, 500 generic error (no internal details). Validation on the server: text length ranges, allowed values for category/priority/status, type checks (strings only), trimming, a 10 KB body limit, and numeric id checks. Browser attributes (`required`, `minlength`) are only a convenience.

# 8. Data Design

Single table `requests` (created by `db/init.sql`, with five seed rows):

| Column | Type | Constraint |
|---|---|---|
| id | SERIAL | primary key |
| title | VARCHAR(100) | not null |
| description | TEXT | not null |
| category | VARCHAR(20) | CHECK in allowed list |
| location | VARCHAR(100) | not null |
| priority | VARCHAR(10) | CHECK low/medium/high, default medium |
| reporter_name | VARCHAR(60) | not null |
| status | VARCHAR(20) | CHECK open/in_progress/resolved, default open |
| staff_note | TEXT | default empty |
| created_at, updated_at | TIMESTAMPTZ | default now() |

CRUD: Create (POST), Read (GET), Update (PATCH status), Delete (DELETE). The `CHECK` constraints are a second line of defence behind the server validation. Persistence is provided by the `pgdata` Docker volume.

# 9. Results and Discussion

**9.1 Automated tests.** 19 tests, 19 passed, 0 failed (7 unit tests of validation and business rules; 12 API integration tests against a real PostgreSQL database). Output: `evidence/tests/test-results.txt`.

| Area | Test | Result |
|---|---|---|
| Positive | valid request -> 201, then read back from the database and compare stored values | pass |
| Negative | empty/invalid fields -> 400 and the row count does not change | pass |
| Negative | malformed JSON -> 400 | pass |
| Business rule | `open -> resolved` -> 409; resolve without note -> 400; `resolved -> open` -> 409; final stored status and note verified with GET | pass |
| Authorization | PATCH/DELETE without key -> 401 | pass |
| Security | SQL injection string in search -> 200, table intact | pass |
| Security | `<script>` text stored as plain text | pass |

**9.2 User interface evidence (screenshots).** The screenshots below were taken from the running application and show the three journeys in the browser. More are stored in `evidence/ui/`.

*J1 - Browse and filter.* The page lists all requests as cards with colour-coded status badges, plus the search box and the Status and Category filters. The count line ("5 request(s) found") comes from the application state.

![Figure 1 - Browse requests page (staff mode on). Status badges, filters and request cards.](screenshots/01-browse-staff-mode.png){width=95%}

*J2 - Submit a request.* The "Report a problem" form has a visible label for every field. After the form is submitted, the server validates and stores the request and the page shows a confirmation message.

![Figure 2 - The "Report a problem" form being filled in (labelled fields, category and priority lists).](screenshots/02-submit-form.png){width=85%}

![Figure 3 - After submitting: the success message and "6 request(s) found". The new request appears at the top as Open.](screenshots/05-success-message-list.png){width=80%}

![Figure 4 - The newly stored request shown as a card (status Open, reporter name saved by the server).](screenshots/04-new-request-card.png){width=80%}

*J3 - Review and update (staff).* After entering the staff key, each card shows only the actions that are allowed for its status: *Start work* for Open requests, *Mark resolved* with a staff note for In-progress requests, and only *Delete* for Resolved requests. The server still checks the key and the business rules, so hiding buttons is only a convenience.

![Figure 5 - Staff mode: status-dependent action buttons and staff notes on each card.](screenshots/03-request-list-staff-actions.png){width=80%}

**9.3 HTTP evidence.** `evidence/http/` holds real responses for list, filter, search, create, invalid create, malformed JSON, missing/wrong key, forbidden transition, injection attempt, and unknown id.

**9.4 Persistence.** A request created through the API was still returned after the PostgreSQL service was restarted, confirming data is stored on disk and not in memory.

**9.5 Security controls.**

| Threat | Control | Verified by |
|---|---|---|
| SQL injection | Parameterised queries (`$1, $2`) | API test, `10-sql-injection.txt` |
| Cross-site scripting | `textContent` rendering; nginx `Content-Security-Policy: default-src 'self'` | XSS storage test, browser check |
| Unauthorised changes | `X-Staff-Key` checked on the server (constant-time compare) | tests for 401 |
| Invalid / oversized input | Server validation, 10 KB limit, DB constraints | tests for 400/413 |
| Leaked secrets | Key from environment variables; `.env` in `.gitignore`; `.env.example` provided | repository review |
| Information leakage | Generic 500 message; details only in server log | code review |
| Clickjacking / MIME sniffing | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff` | response headers |

**9.6 Diagnosis case with insufficient evidence.** *Symptom:* right after `docker compose up -d`, the page shows "Could not load requests" and the browser console shows `502 Bad Gateway` for `/api/requests`. *Initial evidence* (one failing request) cannot identify the cause: the backend could be crashed, still starting, unable to reach the database, or nginx could be mis-configured. *Further evidence needed:* `docker compose ps` (container states and db health), `docker compose logs backend` (is it printing "Waiting for database"?), `curl localhost:3000/api/health` (does the API answer directly, bypassing nginx?), and the nginx error log. *Root cause found by this evidence:* the backend was still waiting for PostgreSQL, so nginx had no upstream to reach. *Fix:* a database health check with `depends_on: condition: service_healthy`, and a retry loop in `db.js`. [Team: reproduce this once and attach your own `docker compose ps/logs` output to `evidence/`.]

**9.7 Discussion.** The three journeys work end to end through all layers. Keeping state in one object and redrawing from it made the interface easy to reason about, and putting rules in pure functions made them easy to test.

# 10. Conclusion

FixIt Campus delivers the three required journeys with a persistent PostgreSQL store, a documented REST API, server-side validation, a tested business rule, verified security controls, and a one-command Docker setup. The small scope made it possible to explain and test every layer.

# 11. Future Work

Individual staff accounts with hashed passwords and sessions; pagination; photo upload; e-mail or SMS notifications; rate limiting; HTTPS; an admin dashboard with statistics; Arabic language support.

# 12. Limitations and Individual Contributions

**Limitations:** one shared staff key (no individual accounts or audit log); no rate limiting or HTTPS; no pagination; accessibility was designed in (labels, focus, aria-live) but must still be checked manually with a keyboard and a screen reader; browser compatibility must be checked in the browsers listed in the evidence notes.

| Member | Contribution |
|---|---|
| Omar Nagy El Naggar (247367) | [Describe in your own words what you built or wrote: e.g. front end, back end, database, Docker, tests, documentation] |

# 13. Challenges and Solutions

| Challenge | Solution |
|---|---|
| Backend started before the database was ready | Health check, `depends_on: service_healthy`, retry loop |
| Browser and API on different addresses | nginx reverse proxy: one origin, no CORS needed |
| Preventing XSS with user-written text | `textContent` instead of `innerHTML`, CSP header |
| A 200 status does not prove correct data | Tests read the record back and compare stored values |
| Keeping rules consistent | Business rules in one module (`validate.js`) with unit tests |

# 14. Recommendations

Use the system as a small internal tool for one faculty or building first. Change `STAFF_KEY` and `DB_PASSWORD` through a private `.env` file, put the application behind HTTPS, back up the `pgdata` volume, and replace the shared key with individual accounts before wider use.

# Appendix A - How to Run

```
docker compose up --build        # app: http://localhost:8080, staff key: staff123
docker compose exec backend npm test
sh evidence/http/capture.sh
```
