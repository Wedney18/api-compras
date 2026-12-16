export async function apiRequest(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { accept: 'application/json' };
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;

  const response = await fetch(new URL(path, baseUrl), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const responseText = await response.text();
  let responseBody = null;

  if (responseText) {
    try {
      responseBody = JSON.parse(responseText);
    } catch (error) {
      throw new Error(`A API retornou um corpo que nao e JSON para ${method} ${path}.`, { cause: error });
    }
  }

  return {
    status: response.status,
    headers: response.headers,
    body: responseBody
  };
}
