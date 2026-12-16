import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../middlewares/async-handler.js';
import { purchaseService } from '../services/purchase.service.js';
import { log } from '../utils/logger.js';

const router = Router();

router.use(authenticate);

router.post('/', asyncHandler((req, res) => {
  const purchase = purchaseService.create(req.user.id, req.body.items);
  log('controller', 'purchase.create_response', { purchaseId: purchase.id });
  return res.status(201).json({ purchase });
}));

router.get('/', asyncHandler((req, res) => {
  const purchases = purchaseService.listByUser(req.user.id);
  log('controller', 'purchases.list_response', { userId: req.user.id, count: purchases.length });
  return res.json({ purchases });
}));

router.get('/:id', asyncHandler((req, res) => {
  const purchase = purchaseService.getById(req.user.id, req.params.id);
  log('controller', 'purchase.read_response', { purchaseId: purchase.id });
  return res.json({ purchase });
}));

export default router;
