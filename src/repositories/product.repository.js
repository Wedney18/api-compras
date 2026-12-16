import { Product } from '../models/product.js';
import { log } from '../utils/logger.js';

const products = new Map();

export const productRepository = {
  create(data) {
    const product = new Product(data);
    products.set(product.id, product);
    log('repository', 'product.saved', { productId: product.id });
    return product;
  },

  findAll() {
    log('repository', 'products.listed', { count: products.size });
    return [...products.values()];
  },

  findById(id) {
    const product = products.get(id);
    log('repository', 'product.lookup', { productId: id, found: Boolean(product) });
    return product;
  },

  isReady() {
    return true;
  }
};
