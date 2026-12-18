// All communication with the backend (HTTP requests) is here.
async function call(method, path, body, staffKey) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (staffKey) headers['X-Staff-Key'] = staffKey;

  const response = await fetch('/api' + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return null;            // success, no content

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    // Turn a server error into a JavaScript error with a readable message
    const details = data.details ? ': ' + data.details.join('; ') : '';
    throw new Error((data.error || 'Request failed') + details);
  }
  return data;
}

export const api = {
  list(filters) {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) query.set(key, value); });
    return call('GET', '/requests?' + query.toString());
  },
  create(data) { return call('POST', '/requests', data); },
  changeStatus(id, body, key) { return call('PATCH', `/requests/${id}/status`, body, key); },
  remove(id, key) { return call('DELETE', `/requests/${id}`, null, key); },
};
