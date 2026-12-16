import { Router } from 'express';
import { productService } from '../services/product.service.js';
import { asyncHandler } from '../middlewares/async-handler.js';
import { log } from '../utils/logger.js';

const router = Router();

router.get('/', asyncHandler((req, res) => {
  const products = productService.list();
  log('controller', 'products.list_response', { count: products.length });
  return res.json({ products });
}));

router.get('/:id', asyncHandler((req, res) => {
  const product = productService.get(req.params.id);
  log('controller', 'product.read_response', { productId: product.id });
  return res.json({ product });
}));

export default router;
