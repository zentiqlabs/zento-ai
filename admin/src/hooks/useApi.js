/**
 * Thin wrapper around the Zento REST API.
 * Reads apiUrl and nonce injected by wp_localize_script().
 */
const { apiUrl = '', nonce = '' } = window.zentoAdmin ?? {};

async function request(path, options = {}) {
  const url = apiUrl.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      'X-WP-Nonce': nonce,
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data?.message ?? `HTTP ${res.status}`);
  }

  return data;
}

export const api = {
  get:  (path)         => request(path, { method: 'GET' }),
  post: (path, body)   => request(path, { method: 'POST', body: JSON.stringify(body) }),
};
