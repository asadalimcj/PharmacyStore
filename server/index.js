const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();

app.use(helmet());
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/users',    require('./routes/users'));
app.use('/api/products', require('./routes/products'));
app.use('/api/sales',    require('./routes/sales'));
app.use('/api/alerts',   require('./routes/alerts'));
app.use('/api/reports',  require('./routes/reports'));

// ── Auto seed default admin if no users exist ──
const autoSeed = async () => {
  try {
    const User  = require('./models/User');
    const count = await User.countDocuments();
    if (count === 0) {
      await User.create({
        name:     'Admin',
        email:    'admin@pharmacy.com',
        password: 'admin123',
        role:     'admin',
        isActive: true,
      });
      console.log('──────────────────────────────────────');
      console.log('✅ Default admin created automatically');
      console.log('   Email:    admin@pharmacy.com');
      console.log('   Password: admin123');
      console.log('──────────────────────────────────────');
    }
  } catch (err) {
    console.error('Auto-seed failed:', err.message);
  }
};

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await autoSeed();
    app.listen(process.env.PORT, () =>
      console.log(`Server running on port ${process.env.PORT}`)
    );
  })
  .catch(err => console.error(err));