import { randomUUID } from 'node:crypto';
import { Purchase } from '../models/purchase.js';
import { log } from '../utils/logger.js';

const purchases = new Map();

export const purchaseRepository = {
  create(data) {
    const purchase = new Purchase({ id: randomUUID(), ...data });
    purchases.set(purchase.id, purchase);
    log('repository', 'purchase.saved', { purchaseId: purchase.id });
    return purchase;
  },

  findByUserId(userId) {
    const result = [...purchases.values()].filter((purchase) => purchase.userId === userId);
    log('repository', 'purchases.listed', { userId, count: result.length });
    return result;
  },

  findById(id) {
    const purchase = purchases.get(id);
    log('repository', 'purchase.lookup', { purchaseId: id, found: Boolean(purchase) });
    return purchase;
  }
};
