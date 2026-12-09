const express = require('express');
const store = require('../data/store');
const {
  createError,
  sanitizeText,
  isVolunteerPasswordValid
} = require('../middleware/security');

const router = express.Router();

const ALLOWED_STATUSES = ['Reported', 'In Progress', 'Fixed'];

function isUrgentLeak(leak) {
  if (leak.status === 'Fixed') return false;
  const count = Array.isArray(leak.confirmations) ? leak.confirmations.length : 0;
  const highSeverity = /overflow|burst|pouring|gushing|flood|continuous/.test(
    String(leak.description || '').toLowerCase()
  );
  return count >= 3 || (count >= 2 && highSeverity);
}

function buildMapsUrl(leak) {
  if (typeof leak.lat === 'number' && typeof leak.lng === 'number') {
    return `https://www.google.com/maps?q=${leak.lat},${leak.lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(leak.location)}`;
}

function enrichLeak(leak) {
  const reporter = store.users.find((u) => u.id === leak.reporter_id);
  const confirmations = Array.isArray(leak.confirmations) ? leak.confirmations : [];
  const lat = typeof leak.lat === 'number' ? leak.lat : null;
  const lng = typeof leak.lng === 'number' ? leak.lng : null;
  return {
    ...leak,
    lat,
    lng,
    maps_url: buildMapsUrl({ ...leak, lat, lng }),
    confirmations,
    confirmations_count: confirmations.length,
    urgent: isUrgentLeak(leak),
    reporter_name: reporter ? reporter.name : `User #${leak.reporter_id}`,
    reporter_role: reporter ? reporter.role : 'student'
  };
}

// GET /api/leaks?status=&q=&reporter_id=
router.get('/', (req, res) => {
  const status = String(req.query.status || '').trim();
  const q = sanitizeText(req.query.q || '', 100).toLowerCase();
  const reporterId = Number(req.query.reporter_id);

  const filtered = store.leaks
    .filter((leak) => {
      const matchesStatus = !status || status === 'all' || leak.status === status;
      const matchesReporter = !reporterId || leak.reporter_id === reporterId;
      const matchesQuery =
        !q ||
        leak.location.toLowerCase().includes(q) ||
        leak.description.toLowerCase().includes(q);
      return matchesStatus && matchesReporter && matchesQuery;
    })
    .map(enrichLeak)
    .sort((a, b) => {
      // Open urgent leaks rise to the top; Fixed leaks go after open ones
      const aFixed = a.status === 'Fixed' ? 1 : 0;
      const bFixed = b.status === 'Fixed' ? 1 : 0;
      if (aFixed !== bFixed) return aFixed - bFixed;
      if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
      if (b.confirmations_count !== a.confirmations_count) {
        return b.confirmations_count - a.confirmations_count;
      }
      return b.id - a.id;
    });

  const summary = {
    total: store.leaks.length,
    reported: store.leaks.filter((l) => l.status === 'Reported').length,
    in_progress: store.leaks.filter((l) => l.status === 'In Progress').length,
    fixed: store.leaks.filter((l) => l.status === 'Fixed').length,
    urgent: store.leaks.filter(isUrgentLeak).length
  };

  res.json({ leaks: filtered, summary });
});

// POST /api/leaks { reporter_id, location, description, lat?, lng? }
router.post('/', (req, res, next) => {
  try {
    const reporterId = Number(req.body?.reporter_id);
    const location = sanitizeText(req.body?.location, 120);
    const description = sanitizeText(req.body?.description, 600);

    let lat = null;
    let lng = null;
    if (req.body?.lat !== undefined && req.body?.lat !== null && req.body?.lat !== '') {
      const parsedLat = Number(req.body.lat);
      const parsedLng = Number(req.body.lng);
      if (
        !Number.isFinite(parsedLat) ||
        !Number.isFinite(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        throw createError(400, 'GPS coordinates must be valid latitude (-90..90) and longitude (-180..180).');
      }
      lat = Number(parsedLat.toFixed(6));
      lng = Number(parsedLng.toFixed(6));
    }

    if (!store.users.some((u) => u.id === reporterId)) {
      throw createError(404, 'Reporter user not found. Please sign in first.');
    }
    if (location.length < 3) {
      throw createError(400, 'Location must be between 3 and 120 characters.');
    }
    if (description.length < 10) {
      throw createError(400, 'Description must be between 10 and 600 characters.');
    }

    const nextId = store.leaks.reduce((max, l) => Math.max(max, l.id), 0) + 1;
    const leak = {
      id: nextId,
      reporter_id: reporterId,
      location,
      description,
      status: 'Reported',
      confirmations: [reporterId],
      lat,
      lng
    };
    store.leaks.unshift(leak);

    res.status(201).json({ leak: enrichLeak(leak) });
  } catch (err) {
    next(err);
  }
});

// POST /api/leaks/:id/confirm — Toggle "Still Leaking (+1)" confirmation
router.post('/:id/confirm', (req, res, next) => {
  try {
    const leakId = Number(req.params.id);
    const userId = Number(req.body?.user_id);

    if (!store.users.some((u) => u.id === userId)) {
      throw createError(404, 'User not found. Please sign in first.');
    }

    const leak = store.leaks.find((l) => l.id === leakId);
    if (!leak) {
      throw createError(404, 'Leak report not found.');
    }
    if (leak.status === 'Fixed') {
      throw createError(400, 'Cannot confirm a leak that is already marked Fixed.');
    }

    if (!Array.isArray(leak.confirmations)) leak.confirmations = [];
    const idx = leak.confirmations.indexOf(userId);
    let confirmed;
    if (idx >= 0) {
      leak.confirmations.splice(idx, 1);
      confirmed = false;
    } else {
      leak.confirmations.push(userId);
      confirmed = true;
    }

    res.json({ confirmed, leak: enrichLeak(leak) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/leaks/:id/status (Volunteer only)
router.patch('/:id/status', (req, res, next) => {
  try {
    const leakId = Number(req.params.id);
    const status = String(req.body?.status || '').trim();
    const userId = Number(req.body?.user_id || req.headers['x-user-id']);
    const password = req.headers['x-volunteer-password'] || req.body?.volunteer_password;

    const user = store.users.find((u) => u.id === userId);
    if (!user || user.role !== 'volunteer') {
      throw createError(403, 'Volunteer role required to update leak repair status.');
    }

    if (!isVolunteerPasswordValid(password)) {
      throw createError(401, 'Volunteer password required or invalid (VOLUNTEER_PASSWORD).');
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      throw createError(400, `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.`);
    }

    const leak = store.leaks.find((l) => l.id === leakId);
    if (!leak) {
      throw createError(404, 'Leak report not found.');
    }

    leak.status = status;
    res.json({ leak: enrichLeak(leak) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/leaks/:id
router.delete('/:id', (req, res, next) => {
  try {
    const leakId = Number(req.params.id);
    const userId = Number(req.query.user_id || req.body?.user_id || req.headers['x-user-id']);
    const leak = store.leaks.find((l) => l.id === leakId);
    if (!leak) {
      throw createError(404, 'Leak report not found.');
    }

    const user = store.users.find((u) => u.id === userId);
    if (!user) {
      throw createError(401, 'Sign in required to delete a leak report.');
    }

    if (user.role === 'volunteer') {
      const password = req.headers['x-volunteer-password'] || req.body?.volunteer_password;
      if (!isVolunteerPasswordValid(password)) {
        throw createError(401, 'Valid volunteer password required.');
      }
    } else if (leak.reporter_id !== user.id) {
      throw createError(403, 'You can only delete your own leak reports.');
    }

    store.leaks = store.leaks.filter((l) => l.id !== leakId);
    res.json({ removed: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
