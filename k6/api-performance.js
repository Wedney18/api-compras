import { apiRequest, responseJson } from './helpers/api.js';
import { buildHtmlReport, buildTextSummary } from './helpers/report.js';

const testData = JSON.parse(open('./data.json'));
const baseUrl = (__ENV.K6_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const email = __ENV.TEST_USER_EMAIL;
const password = __ENV.TEST_USER_PASSWORD;
const registrationPassword = __ENV.TEST_REGISTER_PASSWORD;

if (!/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(baseUrl)) {
  throw new Error('K6_BASE_URL must point to a local loopback API.');
}
if (!email || !password || !registrationPassword) {
  throw new Error('Configure TEST_USER_EMAIL, TEST_USER_PASSWORD and TEST_REGISTER_PASSWORD in .env.');
}

const metadata = {
  baseUrl,
  maxVUs: 50,
  rampUp: '5s',
  holdDuration: '1m',
  thresholdMs: 200
};

const operations = [
  { id: 'health', label: 'GET /health' },
  { id: 'register', label: 'POST /api/auth/register' },
  { id: 'login', label: 'POST /api/auth/login' },
  { id: 'products', label: 'GET /api/products' },
  { id: 'product', label: 'GET /api/products/{id}' },
  { id: 'purchases', label: 'GET /api/purchases' },
  { id: 'purchase', label: 'POST /api/purchases' },
  { id: 'purchaseById', label: 'GET /api/purchases/{id}' }
];

const operationThresholds = Object.fromEntries(
  operations.map((operation) => [
    `api_operation_duration{operation:${operation.id}}`,
    [`p(95)<${metadata.thresholdMs}`]
  ])
);

export const options = {
  stages: [
    { duration: metadata.rampUp, target: metadata.maxVUs },
    { duration: metadata.holdDuration, target: metadata.maxVUs },
    { duration: '5s', target: 0 }
  ],
  thresholds: {
    ...operationThresholds,
    checks: ['rate==1'],
    http_req_failed: ['rate<0.01']
  }
};

let createdPurchaseId;
const runId = Date.now().toString(36);

export default function () {
  apiRequest({
    baseUrl,
    method: 'GET',
    path: testData.paths.health,
    operation: 'health',
    expectedStatus: testData.statuses.health
  });

  if (__ITER === 0) {
    const emailForVu = `${testData.registration.emailPrefix}-${runId}-${__VU}@example.com`;
    apiRequest({
      baseUrl,
      method: 'POST',
      path: testData.paths.register,
      operation: 'register',
      expectedStatus: testData.statuses.register,
      body: {
        name: testData.registration.name,
        email: emailForVu,
        password: registrationPassword
      }
    });
  }

  const loginResponse = apiRequest({
    baseUrl,
    method: 'POST',
    path: testData.paths.login,
    operation: 'login',
    expectedStatus: testData.statuses.login,
    body: { email, password }
  });
  const loginBody = responseJson(loginResponse, 'login');
  if (!loginBody.token || typeof loginBody.token !== 'string') {
    throw new Error('Login response did not contain a token.');
  }
  const token = loginBody.token;

  apiRequest({
    baseUrl,
    method: 'GET',
    path: testData.paths.products,
    operation: 'products',
    expectedStatus: testData.statuses.products
  });

  apiRequest({
    baseUrl,
    method: 'GET',
    path: testData.paths.productById.replace(
      '{id}',
      encodeURIComponent(testData.products.detailId)
    ),
    operation: 'product',
    expectedStatus: testData.statuses.product
  });

  if (__ITER === 0) {
    const productId = testData.products.ids[(__VU - 1) % testData.products.ids.length];
    const purchaseResponse = apiRequest({
      baseUrl,
      method: 'POST',
      path: testData.paths.purchases,
      operation: 'purchase',
      expectedStatus: testData.statuses.purchase,
      token,
      body: {
        items: [{ productId, quantity: testData.purchase.quantity }]
      }
    });
    const purchaseBody = responseJson(purchaseResponse, 'purchase');
    if (!purchaseBody.purchase || typeof purchaseBody.purchase.id !== 'string') {
      throw new Error('Purchase response did not contain a purchase ID.');
    }
    createdPurchaseId = purchaseBody.purchase.id;
  }

  apiRequest({
    baseUrl,
    method: 'GET',
    path: testData.paths.purchases,
    operation: 'purchases',
    expectedStatus: testData.statuses.purchases,
    token
  });

  apiRequest({
    baseUrl,
    method: 'GET',
    path: testData.paths.purchaseById.replace(
      '{id}',
      encodeURIComponent(createdPurchaseId)
    ),
    operation: 'purchaseById',
    expectedStatus: testData.statuses.purchases,
    token
  });
}

export function handleSummary(data) {
  return {
    'k6/reports/api-performance.html': buildHtmlReport(data, operations, metadata),
    stdout: buildTextSummary(data, operations, metadata)
  };
}
