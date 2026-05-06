const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcryptjs');
const db      = require('../database/db');
const { protect, authorize } = require('../middleware/auth');

// @GET /api/users
router.get('/', protect, authorize('admin'), (req, res) => {
  try {
    const users = db.prepare(
      'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
    ).all();
    // map to camelCase for frontend
    res.json(users.map(u => ({
      _id:       u.id,
      name:      u.name,
      email:     u.email,
      role:      u.role,
      isActive:  u.is_active === 1,
      createdAt: u.created_at
    })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @PUT /api/users/:id/toggle
router.put('/:id/toggle', protect, authorize('admin'), (req, res) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const newStatus = user.is_active === 1 ? 0 : 1;
    db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(newStatus, req.params.id);
    res.json({
      message:  `User ${newStatus ? 'activated' : 'deactivated'}`,
      isActive: newStatus === 1
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;