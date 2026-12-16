import { randomUUID } from 'node:crypto';
import { User } from '../models/user.js';
import { log } from '../utils/logger.js';

const users = new Map();
const usersByEmail = new Map();

export const userRepository = {
  create({ name, email, passwordHash }) {
    const user = new User({ id: randomUUID(), name, email, passwordHash });
    users.set(user.id, user);
    usersByEmail.set(user.email, user);
    log('repository', 'user.saved', { userId: user.id });
    return user;
  },

  findByEmail(email) {
    const user = usersByEmail.get(email);
    log('repository', 'user.lookup_by_email', { found: Boolean(user) });
    return user;
  },

  findById(id) {
    const user = users.get(id);
    log('repository', 'user.lookup_by_id', { userId: id, found: Boolean(user) });
    return user;
  }
};
