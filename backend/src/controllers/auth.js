const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { registerSchema } = require('../validations/schemas');

const adminEmails = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('FATAL ERROR: JWT_SECRET is not defined in production environments.');
}
const JWT_SECRET = process.env.JWT_SECRET || 'development-only-change-this-secret';

if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET is not configured; using a development-only secret.');
}

async function register(req, res) {
  try {

    const validation = registerSchema.safeParse(req.body);
    if (!validation.success) {
      // Extract clean error messages to send back to the user
      const errors = validation.error.errors.map(err => err.message);
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }
    const { email, password } = req.body;
    
    const existingUser = await db.orm.public.User.where({ email }).first();
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await db.orm.public.User.create({ email, password: hashedPassword });

    return res.status(201).json({ message: 'User registered successfully', userId: user.id,createdAt:user.createdAt});
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await db.orm.public.User.where({ email }).first();
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

    return res.json({ message: 'Login successful', token });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getMe(req, res) {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Verify the user actually still exists in the database
    const user = await db.orm.public.User.where({ id: userId }).first();

    if (!user) {
      return res.status(404).json({ error: 'User no longer exists' });
    }

    const [alerts, channels] = await Promise.all([
      db.orm.public.PriceAlert.where({ userId }).all(),
      db.orm.public.NotificationChannel.where({ userId }).all(),
    ]);

    res.json({
      id: user.id,
      email: user.email,
      isAdmin: adminEmails.includes((user.email || '').toLowerCase()),
      createdAt: user.createdAt || null,
      trackedCount: alerts.length,
      channelCount: channels.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function changePassword(req, res) {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { currentPassword, newPassword } = req.body;
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'New password must be different from your current password' });
    }

    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await db.orm.public.User.where({ id: userId }).update({ password: hashedPassword });

    return res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function deleteMe(req, res) {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { password } = req.body;
    const user = await db.orm.public.User.where({ id: userId }).first();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: 'Incorrect password' });
    }

    const userAlerts = await db.orm.public.PriceAlert.where({ userId }).all();
    await db.orm.public.PriceAlert.where({ userId }).delete();

    for (const alert of userAlerts) {
      const remaining = await db.orm.public.PriceAlert.where({ productId: alert.productId }).all();
      if (remaining.length === 0) {
        await db.orm.public.Product.where({ id: alert.productId }).delete();
      }
    }

    await db.orm.public.User.where({ id: userId }).delete();
    return res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { register, login, getMe, changePassword, deleteMe };