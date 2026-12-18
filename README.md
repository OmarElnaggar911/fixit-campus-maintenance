# FixIt Campus - Maintenance Request Hub
CSE362c / CSE5531 Web Design Concepts - ServiceHub project (domain: **campus maintenance**).
Students report broken things on campus (lights, leaks, Wi-Fi...). Staff track each request until it is fixed.

## Prerequisites
Docker Desktop (or Docker Engine + Compose v2). Nothing else needs installing.

## Run
```bash
docker compose up --build
```
- App: http://localhost:8080
- API (for curl): http://localhost:3000/api/health
- Staff key (demo default): `staff123` (change it by copying `.env.example` to `.env`)
- Stop: `Ctrl+C`, then `docker compose down` (add `-v` to also delete the saved data)

Data lives in the `pgdata` Docker volume, so it survives `docker compose restart` and `docker compose down`/`up`.

## The three user journeys
| Journey | Who | Steps |
|---|---|---|
| **J1 Browse** | anyone | Open the app -> see all requests -> use Search / Status / Category -> click Apply |
| **J2 Submit** | anyone | Fill "Report a problem" -> Submit -> server validates and saves -> new card appears as *Open* |
| **J3 Update** | staff | Enter staff key -> Sign in -> on a card click *Start work*, then add a note and *Mark resolved* |

Complete path of every journey: browser action -> HTTP request -> server validation and rules -> PostgreSQL -> response -> screen redraw.

## Tests
```bash
docker compose exec backend npm run test:unit   # validation + business rules
docker compose exec backend npm test            # unit + API integration tests (19 tests)
sh evidence/http/capture.sh                     # saves real HTTP responses in evidence/http
```

## Project structure
```
docker-compose.yml        the 3 containers
db/init.sql               table + sample data
backend/src/server.js     routes (REST API)     backend/src/validate.js  validation + business rules
backend/src/db.js         database connection   backend/test/            unit + API tests
frontend/nginx.conf       web server + /api proxy
frontend/public/          index.html, css/style.css, js/{state,api,render,main}.js
docs/                     API.md, CODE_WALKTHROUGH.md, REPORT.md/.docx, architecture.png
evidence/                 HTTP, test and UI evidence
```
Docs: [API](docs/API.md) | [Code walkthrough](docs/CODE_WALKTHROUGH.md) | [Report](docs/REPORT.md)
