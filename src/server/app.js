import express from 'express';
import swaggerUi from 'swagger-ui-express';
import authController from '../controllers/auth.controller.js';
import productController from '../controllers/product.controller.js';
import purchaseController from '../controllers/purchase.controller.js';
import { notFoundHandler, errorHandler } from '../middlewares/error-handler.middleware.js';
import { productRepository } from '../repositories/product.repository.js';
import { log } from '../utils/logger.js';
import swaggerDocument from '../../swagger.js';

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  log('middleware', 'request.received', { method: req.method, path: req.path });
  next();
});

app.get('/health', (req, res) => {
  const healthy = productRepository.isReady();
  log('controller', 'health.checked', { healthy });
  return res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'unhealthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authController);
app.use('/api/products', productController);
app.use('/api/purchases', purchaseController);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
app.get('/api-docs.json', (req, res) => res.json(swaggerDocument));

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
