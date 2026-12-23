const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../config/env');

// For the live connection, which has no request or response
const isAdminToken = async (token) => {
  try {
    const { id } = jwt.verify(token, getJwtSecret());
    return Boolean(await User.findById(id).select('-password'));
  } catch {
    return false;
  }
};

const protect = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, getJwtSecret());
  } catch {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }

  try {
    const user = await User.findById(decoded.id).select('-password');
    // A valid token for a deleted account must not pass.
    if (!user) {
      return res.status(401).json({ message: 'Not authorized, account not found' });
    }
    req.user = user;
  } catch (error) {
    console.error(`Auth lookup error: ${error.message}`);
    return res.status(500).json({ message: 'Server error checking authorization' });
  }
  return next();
};

module.exports = { protect, isAdminToken };
