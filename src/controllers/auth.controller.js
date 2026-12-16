import { Router } from 'express';
import { authService } from '../services/auth.service.js';
import { asyncHandler } from '../middlewares/async-handler.js';
import { log } from '../utils/logger.js';

const router = Router();

router.post('/register', asyncHandler((req, res) => {
  const { name, email, password } = req.body;
  if (typeof name !== 'string' || !name.trim() ||
      typeof email !== 'string' || !email.trim() ||
      typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({
      error: 'Informe name, email e password com pelo menos 8 caracteres.'
    });
  }
  const result = authService.register({ name, email, password });
  log('controller', 'auth.register_response', { userId: result.user.id });
  return res.status(201).json(result);
}));

router.post('/login', asyncHandler((req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Informe email e password.' });
  }
  const result = authService.login({ email, password });
  log('controller', 'auth.login_response', { userId: result.user.id });
  return res.json(result);
}));

export default router;
