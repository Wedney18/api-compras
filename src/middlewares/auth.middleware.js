import jwt from 'jsonwebtoken';
import { AppError } from '../models/app-error.js';
import { log } from '../utils/logger.js';

const jwtSecret = process.env.JWT_SECRET || 'development-only-secret-change-me';

export function authenticate(req, res, next) {
  const authorization = req.get('authorization');
  if (!authorization || !authorization.startsWith('Bearer ')) {
    log('middleware', 'auth.token_missing', { path: req.path });
    return next(new AppError('Token de autenticacao obrigatorio.', 401));
  }

  try {
    const payload = jwt.verify(authorization.slice(7), jwtSecret);
    if (typeof payload !== 'object' || typeof payload.sub !== 'string') {
      throw new Error('Invalid token subject');
    }
    req.user = { id: payload.sub };
    log('middleware', 'auth.token_valid', { userId: payload.sub });
    return next();
  } catch {
    log('middleware', 'auth.token_invalid', { path: req.path });
    return next(new AppError('Token invalido ou expirado.', 401));
  }
}
