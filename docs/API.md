# FixIt Campus API Documentation
Base URL: `http://localhost:8080/api` (through nginx) or `http://localhost:3000/api` (direct). Data format: JSON.
Staff-only routes need the header `X-Staff-Key: <key>`.

## Request object
| Field | Type | Notes |
|---|---|---|
| id | number | generated |
| title | string 3-100 | |
| description | string 10-1000 | |
| category | string | electrical, plumbing, network, furniture, cleaning, other |
| location | string 2-100 | |
| priority | string | low, medium (default), high |
| reporter_name | string 2-60 | |
| status | string | open, in_progress, resolved (set by the server) |
| staff_note | string | up to 300 chars |
| created_at / updated_at | timestamp | set by the server |

## Endpoints
| Method | Path | Auth | Success | Purpose |
|---|---|---|---|---|
| GET | /api/health | no | 200 | health check |
| GET | /api/requests | no | 200 | list; optional `status`, `category`, `search` query params (J1) |
| GET | /api/requests/:id | no | 200 | one request |
| POST | /api/requests | no | 201 | create (J2) |
| PATCH | /api/requests/:id/status | staff | 200 | change status (J3) |
| DELETE | /api/requests/:id | staff | 204 | delete |

## Status codes
| Code | Meaning | Example |
|---|---|---|
| 200 / 201 / 204 | OK / created / deleted | |
| 400 | invalid input or filter, malformed JSON | empty title; `?status=bogus` |
| 401 | missing or wrong staff key | PATCH without header |
| 404 | request or route not found | `/api/requests/999999` |
| 409 | business rule violated | `open -> resolved` directly |
| 413 | body larger than 10 KB | |
| 500 | unexpected server error (no details leaked) | |

Error body: `{"error":"Validation failed","details":["Title must be between 3 and 100 characters"]}`

## Examples
```bash
# J1 - list open requests about Wi-Fi
curl "http://localhost:8080/api/requests?status=open&search=wifi"

# J2 - create (returns 201 and the stored record)
curl -X POST http://localhost:8080/api/requests -H "Content-Type: application/json" \
  -d '{"title":"Broken window","description":"Window in room 204 will not close.","category":"other","location":"Room 204","reporter_name":"Sara"}'

# J3 - start work, then resolve (note required)
curl -X PATCH http://localhost:8080/api/requests/3/status -H "Content-Type: application/json" -H "X-Staff-Key: staff123" -d '{"status":"in_progress"}'
curl -X PATCH http://localhost:8080/api/requests/3/status -H "Content-Type: application/json" -H "X-Staff-Key: staff123" -d '{"status":"resolved","staff_note":"Router replaced"}'

# Delete
curl -X DELETE http://localhost:8080/api/requests/3 -H "X-Staff-Key: staff123"
```

## Business rules
1. Status only moves forward: `open -> in_progress -> resolved` (otherwise 409).
2. Resolving requires a staff note of at least 3 characters (otherwise 400).
3. New requests always start as `open`; the client cannot choose the status.
