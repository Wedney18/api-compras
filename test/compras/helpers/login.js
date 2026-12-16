import { expect } from 'chai';
import { apiRequest } from './api.js';

export async function login(baseUrl, path, credentials) {
  const response = await apiRequest(baseUrl, path, {
    method: 'POST',
    body: credentials
  });

  expect(response.status, 'status do login').to.equal(200);
  expect(response.body).to.have.property('token').that.is.a('string').and.not.empty;
  expect(response.body).to.have.property('user').that.is.an('object');
  return response.body;
}
