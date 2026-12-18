# Code Walkthrough (how to explain the project)

## 1. One sentence
A 3-container web app: nginx serves HTML/CSS/JS, JavaScript calls a Node.js API with `fetch`, and the API stores data in PostgreSQL.

## 2. HTML (`frontend/public/index.html`)
- Semantic tags: `<header>`, `<main>`, `<section>`, `<form>`, `<footer>`, headings h1 > h2 > h3.
- Every input has a `<label for="...">` linked to the input `id` (accessibility).
- `skip-link`: keyboard users can jump straight to the content. `aria-live="polite"` on the message line: screen readers announce results.
- `<template id="request-template">`: a hidden blueprint of one request card; JavaScript clones it once per request.
- Browser validation attributes (`required`, `minlength`, `maxlength`) give quick feedback, but the **server validates again** because the browser can be bypassed.

## 3. CSS (`css/style.css`)
Mobile-first: the default layout is one column; `@media (min-width: 700px)` switches to a wide layout (filter bar in one row, form in two columns). `:focus-visible` gives a clear outline for keyboard users.

## 4. JavaScript (modules in `js/`)
| File | Responsibility |
|---|---|
| `state.js` | the single `state` object (requests, filters, staffKey, message) |
| `api.js` | all `fetch` calls to the backend |
| `render.js` | draws the page from the state (`textContent`, never `innerHTML`: prevents XSS) |
| `main.js` | event listeners; pattern **event -> change state -> render** |

Example (J2): submit event -> `FormData` -> `api.create()` -> POST /api/requests -> success or error message -> `loadRequests()` -> `render()`.
`main.js` uses *event delegation*: one click listener on the list handles the buttons of all cards.

## 5. Backend (`backend/src`)
- `server.js`: routes + status codes; SQL uses `$1, $2` placeholders (parameterised queries = no SQL injection).
- `validate.js`: validation rules and the business rule (`TRANSITIONS`), pure functions so they are unit-tested.
- `db.js`: PostgreSQL pool and a retry loop that waits until the database is ready.
- Staff check: `requireStaff` compares `X-Staff-Key` with the `STAFF_KEY` environment variable (constant-time compare).

## 6. Database (`db/init.sql`)
One table `requests` with `CHECK` constraints (second line of defence), defaults, and 5 sample rows. Runs automatically the first time the db container starts.

## 7. Docker
`docker-compose.yml`: `db` (image postgres, volume `pgdata`, healthcheck) -> `backend` (waits for healthy db) -> `frontend` (nginx; forwards `/api/` to `backend:3000` using the service name as host name).

## 8. Questions the doctor may ask
- *Why validate twice?* Browser checks are for convenience; only the server is trusted.
- *Why does a 200 not prove success?* The test reads the record back and checks stored values.
- *How is data persistent?* PostgreSQL + Docker volume.
- *How do you stop XSS?* Text is inserted with `textContent`; nginx sends a Content-Security-Policy.
- *Where is authorization?* Server-side `requireStaff`; hiding buttons in the UI is only cosmetic.
