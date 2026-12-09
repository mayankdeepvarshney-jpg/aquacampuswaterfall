const express = require('express');
const store = require('../data/store');
const { createError, sanitizeText } = require('../middleware/security');

const router = express.Router();

// GET /api/tips?q=&source=
router.get('/', (req, res) => {
  const q = sanitizeText(req.query.q || '', 100).toLowerCase();
  const source = sanitizeText(req.query.source || '', 100);

  const filtered = store.tips.filter((tip) => {
    const matchesSource = !source || source === 'all' || tip.source === source;
    const matchesQuery =
      !q ||
      tip.title.toLowerCase().includes(q) ||
      tip.action.toLowerCase().includes(q) ||
      tip.source.toLowerCase().includes(q);
    return matchesSource && matchesQuery;
  });

  res.json({ tips: filtered, total: filtered.length });
});

// POST /api/tips — Add a campus tip (validated & sanitized)
router.post('/', (req, res, next) => {
  try {
    const title = sanitizeText(req.body?.title, 100);
    const action = sanitizeText(req.body?.action, 400);
    const source = sanitizeText(req.body?.source, 80);
    const rawLiters = Number(req.body?.liters_per_day);
    const liters_per_day = Number.isFinite(rawLiters)
      ? Math.max(1, Math.min(500, Math.round(rawLiters)))
      : 15;

    if (title.length < 4) {
      throw createError(400, 'Tip title must be between 4 and 100 characters.');
    }
    if (action.length < 10) {
      throw createError(400, 'Tip action must be between 10 and 400 characters.');
    }
    if (source.length < 2) {
      throw createError(400, 'Tip source must be between 2 and 80 characters.');
    }

    const nextId = store.tips.reduce((max, t) => Math.max(max, t.id), 0) + 1;
    const tip = { id: nextId, title, action, source, liters_per_day };
    store.tips.unshift(tip);

    res.status(201).json({ tip });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
