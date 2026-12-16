import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Protect routes: requires a valid Bearer JWT.
 * Attaches the user (without password) to req.user.
 */
export async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    let token = '';

    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized. Please log in.' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server auth configuration error (missing JWT secret).' });
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Not authorized. User not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Not authorized. Invalid token.' });
  }
}

/**
 * Sets the owner id used by all private buyer queries. Every buyer record is
 * scoped to the signed-in account so one user cannot read or modify another
 * user's data.
 */
export function attachOwner(req, res, next) {
  req.ownerId = req.user?._id;
  next();
}
