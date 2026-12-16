import { AppError } from '../models/app-error.js';
import { productRepository } from '../repositories/product.repository.js';
import { log } from '../utils/logger.js';

export const productService = {
  list() {
    log('service', 'products.list_requested');
    return productRepository.findAll();
  },

  get(id) {
    const product = productRepository.findById(id);
    if (!product) {
      throw new AppError('Produto nao encontrado.', 404);
    }
    log('service', 'product.read', { productId: id });
    return product;
  }
};
