const db     = require('./db');
const bcrypt = require('bcryptjs');

const seed = () => {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?')
    .get('admin@pharmacy.com');

  if (existing) {
    console.log('✅ Admin already exists');
    return;
  }

  const hashed = bcrypt.hashSync('admin123', 10);
  db.prepare(`
    INSERT INTO users (name, email, password, role, is_active)
    VALUES (?, ?, ?, 'admin', 1)
  `).run('Admin', 'admin@pharmacy.com', hashed);

  console.log('──────────────────────────────────');
  console.log('✅ Default admin created');
  console.log('   Email:    admin@pharmacy.com');
  console.log('   Password: admin123');
  console.log('──────────────────────────────────');
};

module.exports = seed;