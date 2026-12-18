// All validation and business rules live here (pure functions, easy to unit test).
const CATEGORIES = ['electrical', 'plumbing', 'network', 'furniture', 'cleaning', 'other'];
const PRIORITIES = ['low', 'medium', 'high'];
const STATUSES = ['open', 'in_progress', 'resolved'];

// BUSINESS RULE: a request may only move forward: open -> in_progress -> resolved.
const TRANSITIONS = { open: ['in_progress'], in_progress: ['resolved'], resolved: [] };

const trim = (v) => (typeof v === 'string' ? v.trim() : v);

function validateNewRequest(body) {
  body = body || {};
  const errors = [];
  const value = {
    title: trim(body.title),
    description: trim(body.description),
    category: trim(body.category),
    location: trim(body.location),
    priority: trim(body.priority) || 'medium',
    reporter_name: trim(body.reporter_name),
  };
  const checkLength = (field, label, min, max) => {
    const v = value[field];
    if (typeof v !== 'string' || v.length < min || v.length > max) {
      errors.push(`${label} must be between ${min} and ${max} characters`);
    }
  };
  checkLength('title', 'Title', 3, 100);
  checkLength('description', 'Description', 10, 1000);
  checkLength('location', 'Location', 2, 100);
  checkLength('reporter_name', 'Name', 2, 60);
  if (!CATEGORIES.includes(value.category)) errors.push(`Category must be one of: ${CATEGORIES.join(', ')}`);
  if (!PRIORITIES.includes(value.priority)) errors.push(`Priority must be one of: ${PRIORITIES.join(', ')}`);
  return { errors, value };
}

function validateStatusChange(body) {
  body = body || {};
  const errors = [];
  const status = trim(body.status);
  if (body.staff_note !== undefined && typeof body.staff_note !== 'string') errors.push('Staff note must be text');
  const staff_note = typeof body.staff_note === 'string' ? body.staff_note.trim() : '';
  if (!STATUSES.includes(status)) errors.push(`Status must be one of: ${STATUSES.join(', ')}`);
  if (staff_note.length > 300) errors.push('Staff note must be at most 300 characters');
  // BUSINESS RULE: resolving a request requires a note explaining what was done.
  if (status === 'resolved' && staff_note.length < 3) errors.push('A staff note is required when resolving a request');
  return { errors, value: { status, staff_note } };
}

const canTransition = (from, to) => (TRANSITIONS[from] || []).includes(to);

module.exports = { CATEGORIES, PRIORITIES, STATUSES, validateNewRequest, validateStatusChange, canTransition };
