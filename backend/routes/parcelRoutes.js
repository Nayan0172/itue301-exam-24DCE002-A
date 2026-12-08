import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import {
  bookParcel,
  cancelMyParcel,
  getMyParcels,
  updateParcelStatus,
} from '../controllers/parcelController.js';
import authGuard from '../middleware/authGuard.js';
import authorize from '../middleware/authorize.js';
import validateParcel from '../middleware/validateParcel.js';

const router = Router();

router.post('/', authGuard, authorize('customer'), validateParcel, asyncHandler(bookParcel));
router.get('/my', authGuard, authorize('customer'), asyncHandler(getMyParcels));
router.patch('/:id/cancel', authGuard, authorize('customer'), asyncHandler(cancelMyParcel));
router.patch('/:id/status', authGuard, authorize('agent'), asyncHandler(updateParcelStatus));

export default router;
