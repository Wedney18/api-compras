import { log } from '../utils/logger.js';

export class User {
  constructor({ id, name, email, passwordHash, createdAt = new Date().toISOString() }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
    this.createdAt = createdAt;
    log('model', 'user.created', { userId: id });
  }

  toJSON() {
    const { passwordHash, ...safeUser } = this;
    return safeUser;
  }
}
