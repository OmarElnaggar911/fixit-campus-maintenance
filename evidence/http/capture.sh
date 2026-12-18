#!/bin/sh
# Saves real HTTP responses as evidence. Usage: sh evidence/http/capture.sh [base-url] [staff-key]
BASE=${1:-http://localhost:8080}
KEY=${2:-staff123}
OUT=$(dirname "$0")
J='Content-Type: application/json'
run() { name=$1; shift; { echo "\$ curl $*"; echo; curl -s -i "$@"; echo; } > "$OUT/$name.txt"; }

run 01-list-all            "$BASE/api/requests"
run 02-filter-status       "$BASE/api/requests?status=open"
run 03-search              "$BASE/api/requests?search=wifi"
run 04-create-valid        -X POST "$BASE/api/requests" -H "$J" -d '{"title":"Evidence request","description":"Created by the evidence script.","category":"other","location":"Lab 1","reporter_name":"Tester"}'
run 05-create-invalid      -X POST "$BASE/api/requests" -H "$J" -d '{"title":"","category":"magic"}'
run 06-malformed-json      -X POST "$BASE/api/requests" -H "$J" -d '{bad'
run 07-update-no-key       -X PATCH "$BASE/api/requests/1/status" -H "$J" -d '{"status":"in_progress"}'
run 08-update-wrong-key    -X PATCH "$BASE/api/requests/1/status" -H "$J" -H "X-Staff-Key: wrong" -d '{"status":"in_progress"}'
run 09-skip-step-409       -X PATCH "$BASE/api/requests/3/status" -H "$J" -H "X-Staff-Key: $KEY" -d '{"status":"resolved","staff_note":"skip"}'
run 10-sql-injection       -G "$BASE/api/requests" --data-urlencode "search=' OR 1=1; DROP TABLE requests;--"
run 11-unknown-id-404      "$BASE/api/requests/999999"
echo "Saved to $OUT"
