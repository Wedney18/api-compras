import { AppError } from '../models/app-error.js';
import { productRepository } from '../repositories/product.repository.js';
import { purchaseRepository } from '../repositories/purchase.repository.js';
import { log } from '../utils/logger.js';

export const purchaseService = {
  create(userId, items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError('A compra deve conter ao menos um produto.', 400);
    }

    const normalizedItems = items.map((item) => {
      if (!item || typeof item.productId !== 'string' ||
          !Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new AppError('Cada item deve ter productId e quantity inteiro maior que zero.', 400);
      }

      const product = productRepository.findById(item.productId);
      if (!product) {
        throw new AppError(`Produto ${item.productId} nao encontrado.`, 404);
      }

      return {
        productId: product.id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: product.price,
        subtotal: Number((product.price * item.quantity).toFixed(2))
      };
    });

    const total = Number(normalizedItems.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));
    const purchase = purchaseRepository.create({ userId, items: normalizedItems, total });
    log('service', 'purchase.completed', { purchaseId: purchase.id, userId, total });
    return purchase;
  },

  listByUser(userId) {
    log('service', 'purchases.list_requested', { userId });
    return purchaseRepository.findByUserId(userId);
  },

  getById(userId, purchaseId) {
    const purchase = purchaseRepository.findById(purchaseId);
    if (!purchase || purchase.userId !== userId) {
      throw new AppError('Compra nao encontrada.', 404);
    }
    log('service', 'purchase.read', { purchaseId, userId });
    return purchase;
  }
};
