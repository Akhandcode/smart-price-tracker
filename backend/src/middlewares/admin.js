const admins = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

module.exports = (req, res, next) =>
  admins.includes((req.user?.email || '').toLowerCase())
    ? next()
    : res.status(403).json({ error: 'Forbidden' });