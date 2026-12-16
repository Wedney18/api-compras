import { randomUUID, scryptSync } from 'node:crypto';
import { userRepository } from '../repositories/user.repository.js';
import { productRepository } from '../repositories/product.repository.js';
import { purchaseRepository } from '../repositories/purchase.repository.js';
import { log } from '../utils/logger.js';

function seedPassword(password, salt) {
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

export function seedDatabase() {
  const demoUser = userRepository.create({
    name: 'Ana Compradora',
    email: 'ana@example.com',
    passwordHash: seedPassword('compras123', 'demo-user-salt')
  });
  userRepository.create({
    name: 'Bruno Comprador',
    email: 'bruno@example.com',
    passwordHash: seedPassword('compras123', 'demo-user-salt-2')
  });

  const products = [
    { id: 'produto-cafe', name: 'Cafe em graos', description: 'Pacote de cafe em graos, 500 g.', price: 32.9, stock: 25 },
    { id: 'produto-cha', name: 'Cha verde', description: 'Caixa de cha verde, 20 unidades.', price: 14.5, stock: 40 },
    { id: 'produto-caneca', name: 'Caneca ceramica', description: 'Caneca de ceramica, 300 ml.', price: 24.99, stock: 18 },
    { id: 'produto-livro', name: 'Caderno pautado', description: 'Caderno pautado com 100 folhas.', price: 18, stock: 30 }
  ].map((product) => productRepository.create(product));

  purchaseRepository.create({
    id: randomUUID(),
    userId: demoUser.id,
    items: [
      {
        productId: products[0].id,
        productName: products[0].name,
        quantity: 2,
        unitPrice: products[0].price,
        subtotal: 65.8
      },
      {
        productId: products[2].id,
        productName: products[2].name,
        quantity: 1,
        unitPrice: products[2].price,
        subtotal: 24.99
      }
    ],
    total: 90.79
  });

  log('server', 'database.seeded', { users: 2, products: products.length, purchases: 1 });
}
