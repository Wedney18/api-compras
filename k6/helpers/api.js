import http from 'k6/http';
import { check } from 'k6';
import { Trend } from 'k6/metrics';

const operationDuration = new Trend('api_operation_duration', true);

export function apiRequest({
  baseUrl,
  method,
  path,
  operation,
  expectedStatus,
  token,
  body
}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = http.request(
    method,
    `${baseUrl}${path}`,
    body === undefined ? null : JSON.stringify(body),
    {
      headers,
      tags: { name: `${method} ${path}`, operation }
    }
  );

  operationDuration.add(response.timings.duration, { operation });
  check(response, {
    [`${operation} returns HTTP ${expectedStatus}`]: (result) => result.status === expectedStatus
  }, { operation });

  return response;
}

export function responseJson(response, operation) {
  const body = response.json();
  if (!body || typeof body !== 'object') {
    throw new Error(`${operation} returned an invalid JSON body.`);
  }
  return body;
}
