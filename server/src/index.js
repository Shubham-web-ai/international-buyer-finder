import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import connectDB from './config/db.js';
import buyerRoutes from './routes/buyerRoutes.js';
import buyerSearchRoutes from './routes/buyerSearchRoutes.js';
import authRoutes from './routes/authRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import { attachOwner, protect } from './middleware/authMiddleware.js';
import User from './models/User.js';
import Buyer from './models/Buyer.js';

// Load environment variables from .env file into process.env
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Needed when deployed behind a reverse proxy (Render/Railway/Nginx/etc.)
// so rate limiting and IP detection work correctly.
if (NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// ----- Security & core middleware -----
app.use(helmet());

// Limit JSON body size to prevent abuse
app.use(express.json({ limit: '100kb' }));

// Sanitize data to prevent MongoDB operator injection (e.g. {"$gt": ""})
app.use(mongoSanitize());

// CORS: allow the frontend origin(s)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Basic rate limiting (general)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: Number(process.env.RATE_LIMIT_MAX || 300), // requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});

// Stricter limiter for auth endpoints (helps protect against brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Please try again later.' },
});

app.use('/api', apiLimiter);

// ----- Routes -----
// Health check endpoint - useful to confirm the server is running
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Buyer Finder API is running',
    environment: NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Auth routes (public: setup-status/login/register; /me is protected inside the router)
app.use('/api/auth', authLimiter, authRoutes);

// Demo data for visitors. Deliberately separate from the private buyer API.
app.use('/api/public', publicRoutes);

// Protected business routes (require JWT). Buyer records are also scoped to
// the authenticated user via attachOwner.
app.use('/api/buyers', protect, attachOwner, buyerRoutes);
// Discovery uses sample/public business data. Saving discoveries is still a
// protected write handled by /api/buyers.
app.use('/api/discover-buyers', buyerSearchRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Central error handler (including CORS errors)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ message: 'CORS blocked: origin not allowed.' });
  }
  const status = err.statusCode || 500;
  res.status(status).json({
    message: NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

// ----- Start server -----
/**
 * One-time migration: older buyer records were not attached to a user.
 * If there is exactly one account, assign legacy records to it so no existing
 * data is lost. With several accounts, an administrator can reassign records
 * manually in MongoDB.
 */
async function backfillBuyerOwnership() {
  try {
    const users = await User.countDocuments();
    if (users !== 1) return;
    const owner = await User.findOne().select('_id');
    if (!owner) return;
    const updated = await Buyer.updateMany(
      { $or: [{ user: { $exists: false } }, { user: null }] },
      { $set: { user: owner._id } }
    );
    if (updated.modifiedCount > 0) {
      console.log(`Assigned ${updated.modifiedCount} legacy buyer record(s) to the existing account.`);
    }
  } catch (error) {
    console.error('Could not backfill buyer ownership:', error.message);
  }
}

const startServer = async () => {
  try {
    await connectDB();
    await backfillBuyerOwnership();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT} (${NODE_ENV})`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
