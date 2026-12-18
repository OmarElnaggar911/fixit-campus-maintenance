// FixIt Campus REST API (Express + PostgreSQL)
const express = require('express');
const crypto = require('crypto');
const db = require('./db');
const v = require('./validate');

const app = express();
app.use(express.json({ limit: '10kb' })); // parse JSON bodies, reject huge ones

// Wrap async handlers so any error goes to the error handler below.
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

// Authorization: staff-only routes need the secret in the X-Staff-Key header.
function requireStaff(req, res, next) {
  const given = Buffer.from(req.get('x-staff-key') || '');
  const expected = Buffer.from(process.env.STAFF_KEY || '');
  const ok = expected.length > 0 && given.length === expected.length && crypto.timingSafeEqual(given, expected);
  if (!ok) return res.status(401).json({ error: 'Staff key missing or wrong' });
  next();
}

const parseId = (s) => (/^\d{1,9}$/.test(s) ? Number(s) : null);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// J1 - Browse / search / filter
app.get('/api/requests', wrap(async (req, res) => {
  const { status, category, search } = req.query;
  const where = [];
  const params = [];
  if (status) {
    if (!v.STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status filter' });
    params.push(status); where.push(`status = $${params.length}`);
  }
  if (category) {
    if (!v.CATEGORIES.includes(category)) return res.status(400).json({ error: 'Invalid category filter' });
    params.push(category); where.push(`category = $${params.length}`);
  }
  if (search) {
    params.push(`%${String(search).slice(0, 100)}%`);
    where.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length} OR location ILIKE $${params.length})`);
  }
  const sql = `SELECT * FROM requests ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC`;
  const result = await db.query(sql, params); // values are passed separately: no SQL injection
  res.json(result.rows);
}));

app.get('/api/requests/:id', wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'Invalid id' });
  const result = await db.query('SELECT * FROM requests WHERE id = $1', [id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
  res.json(result.rows[0]);
}));

// J2 - Create / submit
app.post('/api/requests', wrap(async (req, res) => {
  const { errors, value } = v.validateNewRequest(req.body);
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
  const result = await db.query(
    `INSERT INTO requests (title, description, category, location, priority, reporter_name)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [value.title, value.description, value.category, value.location, value.priority, value.reporter_name]
  );
  res.status(201).json(result.rows[0]);
}));

// J3 - Review / update (staff only)
app.patch('/api/requests/:id/status', requireStaff, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'Invalid id' });
  const { errors, value } = v.validateStatusChange(req.body);
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });
  const current = await db.query('SELECT status FROM requests WHERE id = $1', [id]);
  if (current.rows.length === 0) return res.status(404).json({ error: 'Request not found' });
  const from = current.rows[0].status;
  if (!v.canTransition(from, value.status)) {
    return res.status(409).json({ error: `Cannot change status from "${from}" to "${value.status}"` });
  }
  const result = await db.query(
    'UPDATE requests SET status = $1, staff_note = $2, updated_at = now() WHERE id = $3 RETURNING *',
    [value.status, value.staff_note, id]
  );
  res.json(result.rows[0]);
}));

// Delete (staff only) - completes CRUD
app.delete('/api/requests/:id', requireStaff, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return res.status(400).json({ error: 'Invalid id' });
  const result = await db.query('DELETE FROM requests WHERE id = $1', [id]);
  if (result.rowCount === 0) return res.status(404).json({ error: 'Request not found' });
  res.status(204).end();
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route' }));

// Controlled errors: never leak internal details to the client.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Body too large' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

db.waitForDb().then(() => {
  app.listen(3000, () => console.log('API listening on port 3000'));
}).catch((err) => { console.error(err.message); process.exit(1); });
