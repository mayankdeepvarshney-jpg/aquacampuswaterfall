const express = require('express');
const store = require('../data/store');
const {
  createError,
  sanitizeText,
  isVolunteerPasswordValid
} = require('../middleware/security');

const router = express.Router();

// GET /api/users — List campus users
router.get('/', (req, res) => {
  res.json({ users: store.users });
});

// POST /api/users/login — Simple login by name + role + hostel
router.post('/login', (req, res, next) => {
  try {
    const name = sanitizeText(req.body?.name, 60);
    const role = String(req.body?.role || '').trim().toLowerCase();
    const hostel = sanitizeText(req.body?.hostel || 'Hostel A', 40) || 'Hostel A';
    const volunteerPassword = req.body?.volunteer_password;

    if (name.length < 2) {
      throw createError(400, 'Name must be at least 2 characters long.');
    }
    if (!['student', 'volunteer'].includes(role)) {
      throw createError(400, "Role must be either 'student' or 'volunteer'.");
    }

    if (role === 'volunteer' && !isVolunteerPasswordValid(volunteerPassword)) {
      throw createError(
        401,
        'Invalid volunteer password. Check VOLUNTEER_PASSWORD / ADMIN_PASSWORD.'
      );
    }

    let user = store.users.find(
      (u) => u.name.toLowerCase() === name.toLowerCase() && u.role === role
    );

    if (!user) {
      const nextId = store.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
      user = { id: nextId, name, role, hostel };
      store.users.push(user);
    } else if (req.body?.hostel) {
      user.hostel = hostel;
    }

    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
