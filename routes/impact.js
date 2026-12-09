const express = require('express');
const store = require('../data/store');

const router = express.Router();

const LITERS_PER_FIXED_LEAK = 120;

function getTipLiters(tipId) {
  const tip = store.tips.find((t) => t.id === tipId);
  return tip && Number.isFinite(tip.liters_per_day) ? tip.liters_per_day : 15;
}

// GET /api/impact?user_id=
router.get('/', (req, res) => {
  const userId = Number(req.query.user_id);

  const tipSavingsTotal = store.pledges.reduce(
    (sum, p) => sum + getTipLiters(p.tip_id) * (p.completed ? 1 : 0.4),
    0
  );
  const fixedLeaksCount = store.leaks.filter((l) => l.status === 'Fixed').length;
  const leakSavingsTotal = fixedLeaksCount * LITERS_PER_FIXED_LEAK;
  const campusDaily = Math.round(tipSavingsTotal + leakSavingsTotal);

  let userDaily = 0;
  if (userId) {
    userDaily = Math.round(
      store.pledges
        .filter((p) => p.user_id === userId)
        .reduce((sum, p) => sum + getTipLiters(p.tip_id) * (p.completed ? 1 : 0.4), 0)
    );
  }

  // Build Hostel Leaderboard
  const hostelMap = new Map();
  const ensureHostel = (name) => {
    const key = name || 'Hostel A';
    if (!hostelMap.has(key)) {
      hostelMap.set(key, {
        hostel: key,
        members: 0,
        pledges_count: 0,
        completed_pledges: 0,
        fixed_leaks: 0,
        liters_saved_per_day: 0
      });
    }
    return hostelMap.get(key);
  };

  for (const user of store.users) {
    const entry = ensureHostel(user.hostel || 'Hostel A');
    entry.members += 1;
  }

  for (const pledge of store.pledges) {
    const user = store.users.find((u) => u.id === pledge.user_id);
    const entry = ensureHostel(user ? user.hostel : 'Hostel A');
    entry.pledges_count += 1;
    if (pledge.completed) entry.completed_pledges += 1;
    entry.liters_saved_per_day += Math.round(
      getTipLiters(pledge.tip_id) * (pledge.completed ? 1 : 0.4)
    );
  }

  for (const leak of store.leaks) {
    if (leak.status !== 'Fixed') continue;
    const match = String(leak.location || '').match(/hostel\s+[a-z0-9]+/i);
    const reporter = store.users.find((u) => u.id === leak.reporter_id);
    const hostelName = match ? match[0].replace(/\b\w/g, (c) => c.toUpperCase()) : reporter?.hostel || 'Campus General';
    const entry = ensureHostel(hostelName);
    entry.fixed_leaks += 1;
    entry.liters_saved_per_day += LITERS_PER_FIXED_LEAK;
  }

  const leaderboard = Array.from(hostelMap.values()).sort(
    (a, b) => b.liters_saved_per_day - a.liters_saved_per_day
  );

  res.json({
    campus: {
      liters_saved_per_day: campusDaily,
      monthly_liters_saved: campusDaily * 30,
      fixed_leaks_count: fixedLeaksCount
    },
    user: userId
      ? {
          user_id: userId,
          liters_saved_per_day: userDaily,
          monthly_liters_saved: userDaily * 30
        }
      : null,
    leaderboard
  });
});

module.exports = router;
