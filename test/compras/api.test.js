import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'mocha';
import { expect } from 'chai';
import dotenv from 'dotenv';
import { apiRequest } from './helpers/api.js';
import { login } from './helpers/login.js';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const testData = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf8'));

function getCredentials(user) {
  const email = process.env[user.emailEnv];
  const password = process.env[user.passwordEnv];

  if (!email || !password) {
    throw new Error(`Configure ${user.emailEnv} e ${user.passwordEnv} no arquivo .env.`);
  }

  return { email, password };
}

function pathForId(pathTemplate, id) {
  return pathTemplate.replace('{id}', encodeURIComponent(id));
}

function closeServer(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
}

describe('API de compras', function () {
  let server;
  let baseUrl;
  let primaryCredentials;
  let secondaryCredentials;
  let primaryAuth;
  let secondaryAuth;
  let demoPurchaseId;

  before(async function () {
    primaryCredentials = getCredentials(testData.users.primary);
    secondaryCredentials = getCredentials(testData.users.secondary);
    const registrationPassword = process.env[testData.users.registration.passwordEnv];
    if (!registrationPassword) {
      throw new Error(`Configure ${testData.users.registration.passwordEnv} no arquivo .env.`);
    }

    if (process.env.TEST_API_BASE_URL) {
      const configuredUrl = new URL(process.env.TEST_API_BASE_URL);
      if (!['localhost', '127.0.0.1', '[::1]'].includes(configuredUrl.hostname)) {
        throw new Error('TEST_API_BASE_URL deve apontar para loopback; a suite executa operacoes mutaveis.');
      }
      baseUrl = configuredUrl.toString().replace(/\/$/, '');
    } else {
      const { default: app } = await import('../../src/server/app.js');
      const { seedDatabase } = await import('../../src/server/seed.js');
      seedDatabase();
      server = await new Promise((resolve, reject) => {
        const localServer = app.listen(0, '127.0.0.1', () => resolve(localServer));
        localServer.once('error', reject);
      });
      baseUrl = `http://127.0.0.1:${server.address().port}`;
    }

    try {
      primaryAuth = await login(baseUrl, testData.paths.login, primaryCredentials);
      secondaryAuth = await login(baseUrl, testData.paths.login, secondaryCredentials);

      const purchases = await apiRequest(baseUrl, testData.paths.purchases, {
        token: primaryAuth.token
      });
      expect(purchases.status).to.equal(testData.expected.status.purchases);
      expect(purchases.body.purchases).to.be.an('array').that.is.not.empty;
      demoPurchaseId = purchases.body.purchases[0].id;
      expect(demoPurchaseId).to.be.a('string').and.not.empty;
    } catch (error) {
      if (server) {
        await closeServer(server);
        server = undefined;
      }
      throw error;
    }
  });

  after(async function () {
    if (server) await closeServer(server);
  });

  it('GET /health retorna estado operacional', async function () {
    const response = await apiRequest(baseUrl, testData.paths.health);

    expect(response.status).to.equal(testData.expected.status.health);
    expect(response.body.status).to.equal(testData.expected.healthStatus);
    expect(response.body.uptime).to.be.a('number');
    expect(Number.isNaN(Date.parse(response.body.timestamp))).to.equal(false);
  });

  it('POST /api/auth/register cadastra usuario valido', async function () {
    const email = `${testData.users.registration.emailPrefix}-${randomUUID()}@example.com`;
    const response = await apiRequest(baseUrl, testData.paths.register, {
      method: 'POST',
      body: {
        name: testData.users.registration.name,
        email,
        password: process.env[testData.users.registration.passwordEnv]
      }
    });

    expect(response.status).to.equal(testData.expected.status.register);
    expect(response.body.user).to.include({
      name: testData.users.registration.name,
      email
    });
    expect(response.body.user.id).to.be.a('string').and.not.empty;
    expect(response.body.user).not.to.have.property('password');
    expect(response.body.user).not.to.have.property('passwordHash');
    expect(response.body.token).to.be.a('string').and.not.empty;
  });

  it('POST /api/auth/register rejeita dados ausentes', async function () {
    const response = await apiRequest(baseUrl, testData.paths.register, {
      method: 'POST',
      body: {}
    });

    expect(response.status).to.equal(testData.expected.status.invalidRequest);
    expect(response.body.error).to.equal(testData.expected.errors.registerInvalid);
  });

  it('POST /api/auth/register rejeita e-mail duplicado', async function () {
    const response = await apiRequest(baseUrl, testData.paths.register, {
      method: 'POST',
      body: {
        name: testData.users.primary.name,
        email: primaryCredentials.email,
        password: primaryCredentials.password
      }
    });

    expect(response.status).to.equal(testData.expected.status.duplicateUser);
    expect(response.body.error).to.equal(testData.expected.errors.duplicateUser);
  });

  it('POST /api/auth/login autentica usuario valido', async function () {
    const response = await apiRequest(baseUrl, testData.paths.login, {
      method: 'POST',
      body: primaryCredentials
    });

    expect(response.status).to.equal(testData.expected.status.login);
    expect(response.body.user.email).to.equal(primaryCredentials.email);
    expect(response.body.token).to.be.a('string').and.not.empty;
  });

  it('POST /api/auth/login rejeita credenciais invalidas', async function () {
    const response = await apiRequest(baseUrl, testData.paths.login, {
      method: 'POST',
      body: {
        email: primaryCredentials.email,
        password: testData.users.invalidPassword
      }
    });

    expect(response.status).to.equal(testData.expected.status.invalidCredentials);
    expect(response.body.error).to.equal(testData.expected.errors.invalidCredentials);
  });

  it('GET /api/products lista os produtos de demonstracao', async function () {
    const response = await apiRequest(baseUrl, testData.paths.products);

    expect(response.status).to.equal(testData.expected.status.products);
    expect(response.body.products.map((product) => product.id))
      .to.have.members(testData.products.expectedIds);
  });

  it('GET /api/products/:id retorna um produto existente', async function () {
    const response = await apiRequest(
      baseUrl,
      pathForId(testData.paths.productById, testData.products.existingId)
    );

    expect(response.status).to.equal(testData.expected.status.product);
    expect(response.body.product.id).to.equal(testData.products.existingId);
    expect(response.body.product.name).to.be.a('string').and.not.empty;
    expect(response.body.product.price).to.be.a('number');
  });

  it('GET /api/products/:id retorna 404 para produto inexistente', async function () {
    const response = await apiRequest(
      baseUrl,
      pathForId(testData.paths.productById, testData.products.missingId)
    );

    expect(response.status).to.equal(testData.expected.status.notFound);
    expect(response.body.error).to.equal(testData.expected.errors.productNotFound);
  });

  it('GET /api/purchases lista compras do usuario autenticado', async function () {
    const response = await apiRequest(baseUrl, testData.paths.purchases, {
      token: primaryAuth.token
    });

    expect(response.status).to.equal(testData.expected.status.purchases);
    expect(response.body.purchases).to.be.an('array').that.is.not.empty;
    expect(response.body.purchases[0].total).to.equal(testData.purchases.expectedSeedTotal);
  });

  it('GET /api/purchases rejeita requisicao sem token', async function () {
    const response = await apiRequest(baseUrl, testData.paths.purchases);

    expect(response.status).to.equal(testData.expected.status.unauthenticated);
    expect(response.body.error).to.equal(testData.expected.errors.missingToken);
  });

  it('POST /api/purchases cria uma compra valida', async function () {
    const response = await apiRequest(baseUrl, testData.paths.purchases, {
      method: 'POST',
      token: primaryAuth.token,
      body: testData.purchases.validRequest
    });

    expect(response.status).to.equal(testData.expected.status.purchase);
    expect(response.body.purchase.items)
      .to.have.lengthOf(testData.purchases.validRequest.items.length);
    expect(response.body.purchase.items[0]).to.include({
      productId: testData.products.existingId,
      quantity: testData.purchases.validRequest.items[0].quantity
    });
    expect(response.body.purchase.total).to.equal(testData.purchases.validExpectedTotal);
    expect(response.body.purchase.id).to.be.a('string').and.not.empty;
  });

  it('POST /api/purchases rejeita uma lista de itens vazia', async function () {
    const response = await apiRequest(baseUrl, testData.paths.purchases, {
      method: 'POST',
      token: primaryAuth.token,
      body: testData.purchases.emptyRequest
    });

    expect(response.status).to.equal(testData.expected.status.invalidRequest);
    expect(response.body.error).to.equal(testData.expected.errors.emptyPurchase);
  });

  it('POST /api/purchases rejeita requisicao sem token', async function () {
    const response = await apiRequest(baseUrl, testData.paths.purchases, {
      method: 'POST',
      body: testData.purchases.validRequest
    });

    expect(response.status).to.equal(testData.expected.status.unauthenticated);
    expect(response.body.error).to.equal(testData.expected.errors.missingToken);
  });

  it('POST /api/purchases rejeita produto inexistente', async function () {
    const response = await apiRequest(baseUrl, testData.paths.purchases, {
      method: 'POST',
      token: primaryAuth.token,
      body: testData.purchases.missingProductRequest
    });

    expect(response.status).to.equal(testData.expected.status.notFound);
    expect(response.body.error).to.equal(testData.expected.errors.purchaseProductNotFound);
  });

  it('GET /api/purchases/:id retorna compra do proprio usuario', async function () {
    const response = await apiRequest(
      baseUrl,
      pathForId(testData.paths.purchaseById, demoPurchaseId),
      { token: primaryAuth.token }
    );

    expect(response.status).to.equal(testData.expected.status.readPurchase);
    expect(response.body.purchase.id).to.equal(demoPurchaseId);
  });

  it('GET /api/purchases/:id rejeita requisicao sem token', async function () {
    const response = await apiRequest(
      baseUrl,
      pathForId(testData.paths.purchaseById, demoPurchaseId)
    );

    expect(response.status).to.equal(testData.expected.status.unauthenticated);
    expect(response.body.error).to.equal(testData.expected.errors.missingToken);
  });

  it('GET /api/purchases/:id retorna 404 para compra inexistente', async function () {
    const response = await apiRequest(
      baseUrl,
      pathForId(testData.paths.purchaseById, testData.purchases.missingPurchaseId),
      { token: primaryAuth.token }
    );

    expect(response.status).to.equal(testData.expected.status.notFound);
    expect(response.body.error).to.equal(testData.expected.errors.missingPurchase);
  });

  it('autentica Bruno para os cenarios de controle de acesso', async function () {
    const response = await login(baseUrl, testData.paths.login, secondaryCredentials);

    expect(response.user.email).to.equal(secondaryCredentials.email);
    expect(response.user.name).to.equal(testData.users.secondary.name);
    secondaryAuth = response;
  });

  it('GET /api/purchases nao retorna compras de outro usuario', async function () {
    const response = await apiRequest(baseUrl, testData.paths.purchases, {
      token: secondaryAuth.token
    });

    expect(response.status).to.equal(testData.expected.status.purchases);
    expect(response.body.purchases).to.be.an('array').that.is.empty;
  });

  it('GET /api/purchases/:id nao permite acessar compra de outro usuario', async function () {
    const response = await apiRequest(
      baseUrl,
      pathForId(testData.paths.purchaseById, demoPurchaseId),
      { token: secondaryAuth.token }
    );

    expect(response.status).to.equal(testData.expected.status.notFound);
    expect(response.body.error).to.equal(testData.expected.errors.missingPurchase);
  });
});
