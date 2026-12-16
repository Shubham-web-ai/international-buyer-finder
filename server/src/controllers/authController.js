import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/**
 * POST /api/auth/register
 * Creates a user account.
 * - If no users exist yet, the first account can be created openly (bootstrap).
 * - After that, registration is blocked unless ALLOW_REGISTRATION=true.
 */
export const register = async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || name.length < 2) {
      return res.status(400).json({ message: 'Name is required (min 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'A valid email is required.' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }

    const userCount = await User.countDocuments();
    const allowRegistration = process.env.ALLOW_REGISTRATION === 'true';

    if (userCount > 0 && !allowRegistration) {
      return res.status(403).json({
        message: 'Registration is disabled. Ask the administrator to create an account.',
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({ name, email, password });
    const token = generateToken(user._id);

    return res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    if (error?.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    console.error('Register error:', error.message);
    return res.status(500).json({ message: 'Failed to register user.' });
  }
};

/**
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = generateToken(user._id);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({ message: 'Failed to log in.' });
  }
};

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  return res.json({ user: req.user });
};

/**
 * GET /api/auth/setup-status
 * Public endpoint so the frontend knows whether to show "Create first account".
 */
export const getSetupStatus = async (req, res) => {
  try {
    const userCount = await User.countDocuments();
    res.json({
      needsSetup: userCount === 0,
      allowRegistration: process.env.ALLOW_REGISTRATION === 'true',
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to check setup status.' });
  }
};
