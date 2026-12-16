import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { AppError } from '../models/app-error.js';
import { userRepository } from '../repositories/user.repository.js';
import { log } from '../utils/logger.js';

const jwtSecret = process.env.JWT_SECRET || 'development-only-secret-change-me';
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1h';

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, hash] = storedHash.split(':');
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function createToken(user) {
  return jwt.sign({ sub: user.id }, jwtSecret, { expiresIn: jwtExpiresIn });
}

export const authService = {
  register({ name, email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    if (userRepository.findByEmail(normalizedEmail)) {
      log('service', 'auth.registration_rejected', { reason: 'email_exists' });
      throw new AppError('Este e-mail ja esta cadastrado.', 409);
    }

    const user = userRepository.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password)
    });
    log('service', 'auth.user_registered', { userId: user.id });
    return { user: user.toJSON(), token: createToken(user) };
  },

  login({ email, password }) {
    const user = userRepository.findByEmail(email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      log('service', 'auth.login_rejected', { reason: 'invalid_credentials' });
      throw new AppError('E-mail ou senha invalidos.', 401);
    }

    log('service', 'auth.login_succeeded', { userId: user.id });
    return { user: user.toJSON(), token: createToken(user) };
  }
};
