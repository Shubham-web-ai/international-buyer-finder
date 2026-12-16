import express from 'express';
import {
  discoverBuyers,
  discoverBuyerFilters,
  discoverBuyerStatus,
} from '../controllers/buyerSearchController.js';

const router = express.Router();

// Status & filter options (keep these before any "/:id" style routes)
router.get('/status', discoverBuyerStatus);
router.get('/filters', discoverBuyerFilters);

// Main search endpoint
router.get('/', discoverBuyers);

export default router;
