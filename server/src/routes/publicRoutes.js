import express from 'express';
import { getDemoStats } from '../controllers/publicController.js';

const router = express.Router();

// No JWT required. Contains sample data only.
router.get('/dashboard-stats', getDemoStats);

export default router;
