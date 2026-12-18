// Integration tests: need the API running (docker compose up). Run: docker compose exec backend npm test
const test = require('node:test');
const assert = require('node:assert');

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const KEY = process.env.STAFF_KEY || 'staff123';

async function call(method, path, body, key) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (key) headers['X-Staff-Key'] = key;
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const sample = { title: 'Test request', description: 'This is a test request for the API.', category: 'other', location: 'Test room', reporter_name: 'Tester' };

test('GET /api/requests returns a list (J1)', async () => {
  const r = await call('GET', '/api/requests');
  assert.strictEqual(r.status, 200);
  assert.ok(Array.isArray(r.body));
});

test('filter by status only returns that status', async () => {
  const r = await call('GET', '/api/requests?status=open');
  assert.ok(r.body.every((x) => x.status === 'open'));
});

test('invalid filter value returns 400', async () => {
  assert.strictEqual((await call('GET', '/api/requests?status=bogus')).status, 400);
});

test('SQL injection attempt in search is harmless', async () => {
  const r = await call('GET', "/api/requests?search=' OR 1=1; DROP TABLE requests;--");
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await call('GET', '/api/requests')).status, 200); // table still exists
});

test('POST valid request returns 201 and the data is really stored (J2)', async () => {
  const created = await call('POST', '/api/requests', sample);
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.body.status, 'open'); // server sets status, not the client
  const stored = await call('GET', '/api/requests/' + created.body.id);
  assert.strictEqual(stored.body.title, sample.title);
  await call('DELETE', '/api/requests/' + created.body.id, null, KEY);
});

test('POST invalid request returns 400 and stores nothing', async () => {
  const before = (await call('GET', '/api/requests')).body.length;
  const r = await call('POST', '/api/requests', { ...sample, title: '' });
  assert.strictEqual(r.status, 400);
  assert.ok(r.body.details.length > 0);
  assert.strictEqual((await call('GET', '/api/requests')).body.length, before);
});

test('malformed JSON returns 400', async () => {
  const res = await fetch(BASE + '/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.strictEqual(res.status, 400);
});

test('status change without staff key returns 401', async () => {
  assert.strictEqual((await call('PATCH', '/api/requests/1/status', { status: 'in_progress' })).status, 401);
});

test('unknown id returns 404', async () => {
  assert.strictEqual((await call('PATCH', '/api/requests/999999/status', { status: 'in_progress' }, KEY)).status, 404);
});

test('BUSINESS RULE: full workflow and forbidden transitions (J3)', async () => {
  const id = (await call('POST', '/api/requests', sample)).body.id;
  // cannot skip in_progress
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/status`, { status: 'resolved', staff_note: 'Done' }, KEY)).status, 409);
  // open -> in_progress
  const step1 = await call('PATCH', `/api/requests/${id}/status`, { status: 'in_progress' }, KEY);
  assert.strictEqual(step1.status, 200);
  // resolving without a note is rejected
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/status`, { status: 'resolved' }, KEY)).status, 400);
  // in_progress -> resolved with note
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/status`, { status: 'resolved', staff_note: 'Fixed it' }, KEY)).status, 200);
  // check the STORED data, not just the status code
  const stored = (await call('GET', '/api/requests/' + id)).body;
  assert.strictEqual(stored.status, 'resolved');
  assert.strictEqual(stored.staff_note, 'Fixed it');
  // cannot reopen
  assert.strictEqual((await call('PATCH', `/api/requests/${id}/status`, { status: 'open' }, KEY)).status, 409);
  await call('DELETE', '/api/requests/' + id, null, KEY);
});

test('HTML/script text is stored as plain text (frontend escapes it)', async () => {
  const xss = { ...sample, title: '<script>alert(1)</script>' };
  const created = await call('POST', '/api/requests', xss);
  assert.strictEqual(created.status, 201);
  assert.strictEqual(created.body.title, '<script>alert(1)</script>');
  await call('DELETE', '/api/requests/' + created.body.id, null, KEY);
});

test('DELETE without key returns 401, with key returns 204', async () => {
  const id = (await call('POST', '/api/requests', sample)).body.id;
  assert.strictEqual((await call('DELETE', '/api/requests/' + id)).status, 401);
  assert.strictEqual((await call('DELETE', '/api/requests/' + id, null, KEY)).status, 204);
  assert.strictEqual((await call('GET', '/api/requests/' + id)).status, 404);
});
