import express from 'express';
import {
  getBuyers,
  getBuyerById,
  createBuyer,
  updateBuyer,
  deleteBuyer,
  getBuyerStats,
} from '../controllers/buyerController.js';
import { validateObjectId } from '../middleware/validateObjectId.js';

const router = express.Router();

// Stats route must come BEFORE /:id, otherwise "stats" would be treated as an id
router.get('/stats/summary', getBuyerStats);

router.get('/', getBuyers);
router.get('/:id', validateObjectId('id'), getBuyerById);
router.post('/', createBuyer);
router.put('/:id', validateObjectId('id'), updateBuyer);
router.delete('/:id', validateObjectId('id'), deleteBuyer);

export default router;
