// Unit tests: validation and business rules (no database needed)
const test = require('node:test');
const assert = require('node:assert');
const v = require('../src/validate');

const good = { title: 'Broken door', description: 'The door handle fell off today.', category: 'other', location: 'Hall 1', reporter_name: 'Ali' };

test('valid request passes and priority defaults to medium', () => {
  const r = v.validateNewRequest(good);
  assert.deepStrictEqual(r.errors, []);
  assert.strictEqual(r.value.priority, 'medium');
});
test('empty body fails with several errors', () => assert.ok(v.validateNewRequest({}).errors.length >= 5));
test('invalid category is rejected', () => assert.ok(v.validateNewRequest({ ...good, category: 'magic' }).errors.length > 0));
test('title longer than 100 characters is rejected', () => assert.ok(v.validateNewRequest({ ...good, title: 'x'.repeat(101) }).errors.length > 0));
test('non-string values are rejected', () => assert.ok(v.validateNewRequest({ ...good, title: 123 }).errors.length > 0));
test('BUSINESS RULE: only forward transitions are allowed', () => {
  assert.ok(v.canTransition('open', 'in_progress'));
  assert.ok(v.canTransition('in_progress', 'resolved'));
  assert.ok(!v.canTransition('open', 'resolved'));
  assert.ok(!v.canTransition('resolved', 'open'));
});
test('BUSINESS RULE: resolving needs a staff note', () => {
  assert.ok(v.validateStatusChange({ status: 'resolved' }).errors.length > 0);
  assert.deepStrictEqual(v.validateStatusChange({ status: 'resolved', staff_note: 'Fixed' }).errors, []);
});
