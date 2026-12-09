const express = require('express');
const store = require('../data/store');
const {
  createError,
  sanitizeText,
  isVolunteerPasswordValid
} = require('../middleware/security');

const router = express.Router();

// GET /api/alerts — List campus maintenance & eco-drive notices
router.get('/', (req, res) => {
  res.json({ alerts: store.alerts });
});

// POST /api/alerts — Volunteer-only campus notice broadcast
router.post('/', (req, res, next) => {
  try {
    const userId = Number(req.body?.user_id || req.headers['x-user-id']);
    const password = req.headers['x-volunteer-password'] || req.body?.volunteer_password;
    const title = sanitizeText(req.body?.title, 100);
    const message = sanitizeText(req.body?.message, 280);
    const type = req.body?.type === 'drive' ? 'drive' : 'maintenance';

    const user = store.users.find((u) => u.id === userId);
    if (!user || user.role !== 'volunteer') {
      throw createError(403, 'Only volunteers can post campus notices.');
    }
    if (!isVolunteerPasswordValid(password)) {
      throw createError(401, 'Valid volunteer password required.');
    }
    if (title.length < 4 || message.length < 8) {
      throw createError(400, 'Notice title (4+ chars) and message (8+ chars) are required.');
    }

    const nextId = store.alerts.reduce((max, a) => Math.max(max, a.id), 0) + 1;
    const alert = {
      id: nextId,
      title,
      message,
      type,
      author_name: user.name,
      created_at: new Date().toISOString().slice(0, 10)
    };
    store.alerts.unshift(alert);

    res.status(201).json({ alert });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/alerts/:id — Volunteer-only notice removal
router.delete('/:id', (req, res, next) => {
  try {
    const alertId = Number(req.params.id);
    const userId = Number(req.query.user_id || req.body?.user_id || req.headers['x-user-id']);
    const password = req.headers['x-volunteer-password'] || req.body?.volunteer_password;

    const user = store.users.find((u) => u.id === userId);
    if (!user || user.role !== 'volunteer') {
      throw createError(403, 'Only volunteers can remove campus notices.');
    }
    if (!isVolunteerPasswordValid(password)) {
      throw createError(401, 'Valid volunteer password required.');
    }

    const before = store.alerts.length;
    store.alerts = store.alerts.filter((a) => a.id !== alertId);
    if (store.alerts.length === before) {
      throw createError(404, 'Campus notice not found.');
    }

    res.json({ removed: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
