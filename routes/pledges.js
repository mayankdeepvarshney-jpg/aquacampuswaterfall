const express = require('express');
const store = require('../data/store');
const { createError, isValidIsoDate } = require('../middleware/security');

const router = express.Router();

function enrichPledge(pledge) {
  const tip = store.tips.find((t) => t.id === pledge.tip_id);
  return {
    ...pledge,
    tip: tip || {
      id: pledge.tip_id,
      title: `Tip #${pledge.tip_id}`,
      action: 'Conservation action details',
      source: 'Campus Eco-Club'
    }
  };
}

// GET /api/pledges?user_id=
router.get('/', (req, res, next) => {
  try {
    const userId = Number(req.query.user_id);
    if (!userId) {
      throw createError(400, 'Query parameter user_id is required.');
    }
    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      throw createError(404, 'User not found.');
    }

    const userPledges = store.pledges
      .filter((p) => p.user_id === userId)
      .map(enrichPledge);

    const total = userPledges.length;
    const completed = userPledges.filter((p) => p.completed).length;
    const active = total - completed;
    const rate = total ? Math.round((completed / total) * 100) : 0;

    res.json({
      pledges: userPledges,
      summary: { total, completed, active, rate }
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/pledges { user_id, tip_id, start_date? }
router.post('/', (req, res, next) => {
  try {
    const userId = Number(req.body?.user_id);
    const tipId = Number(req.body?.tip_id);
    const startDate = req.body?.start_date
      ? String(req.body.start_date).trim()
      : new Date().toISOString().slice(0, 10);

    if (!store.users.some((u) => u.id === userId)) {
      throw createError(404, 'User not found. Please sign in first.');
    }
    if (!store.tips.some((t) => t.id === tipId)) {
      throw createError(404, 'Selected conservation tip does not exist.');
    }
    if (!isValidIsoDate(startDate)) {
      throw createError(400, 'start_date must be a valid YYYY-MM-DD date.');
    }

    const duplicate = store.pledges.some(
      (p) => p.user_id === userId && p.tip_id === tipId
    );
    if (duplicate) {
      throw createError(409, 'You have already pledged this conservation tip.');
    }

    const pledge = {
      user_id: userId,
      tip_id: tipId,
      start_date: startDate,
      completed: false
    };
    store.pledges.unshift(pledge);

    res.status(201).json({ pledge: enrichPledge(pledge) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/pledges/:tip_id/complete { user_id, completed? }
router.patch('/:tip_id/complete', (req, res, next) => {
  try {
    const tipId = Number(req.params.tip_id);
    const userId = Number(req.body?.user_id);

    if (!userId) {
      throw createError(400, 'user_id is required in request body.');
    }

    const pledge = store.pledges.find(
      (p) => p.user_id === userId && p.tip_id === tipId
    );
    if (!pledge) {
      throw createError(404, 'Pledge not found for this user and tip.');
    }

    if (typeof req.body?.completed === 'boolean') {
      pledge.completed = req.body.completed;
    } else {
      pledge.completed = !pledge.completed;
    }

    res.json({ pledge: enrichPledge(pledge) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/pledges/:tip_id?user_id=
router.delete('/:tip_id', (req, res, next) => {
  try {
    const tipId = Number(req.params.tip_id);
    const userId = Number(req.query.user_id || req.body?.user_id);

    if (!userId) {
      throw createError(400, 'user_id is required.');
    }

    const before = store.pledges.length;
    store.pledges = store.pledges.filter(
      (p) => !(p.user_id === userId && p.tip_id === tipId)
    );
    if (store.pledges.length === before) {
      throw createError(404, 'Pledge not found.');
    }

    res.json({ removed: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
