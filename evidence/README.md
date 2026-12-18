# Evidence folders
- `http/`   - real HTTP requests/responses (run `sh evidence/http/capture.sh`)
- `tests/`  - automated test output (`docker compose exec backend npm test`)
- `ui/`     - browser screenshots you take yourself (list page, form error, staff mode, mobile width) plus the accessibility check notes
Screenshots alone are not enough evidence: always pair them with the HTTP and test output.
