import { log } from '../utils/logger.js';

export class Product {
  constructor({ id, name, description, price, stock, createdAt = new Date().toISOString() }) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.price = price;
    this.stock = stock;
    this.createdAt = createdAt;
    log('model', 'product.created', { productId: id });
  }
}
