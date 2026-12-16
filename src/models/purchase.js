import { log } from '../utils/logger.js';

export class Purchase {
  constructor({ id, userId, items, total, createdAt = new Date().toISOString() }) {
    this.id = id;
    this.userId = userId;
    this.items = items;
    this.total = total;
    this.createdAt = createdAt;
    log('model', 'purchase.created', { purchaseId: id, userId });
  }
}
