const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');

async function request(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`, {
    ...options,
    headers,
  });
  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!response.ok) {
    const error = new Error(payload?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return payload;
}

export function loginRequest(credentials) {
  return request('auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export function getHubs() {
  return request('hubs');
}

export function getParcels(token) {
  return request('parcels/my', { token });
}

export function createParcel(parcel, token) {
  return request('parcels', {
    method: 'POST',
    body: JSON.stringify(parcel),
    token,
  });
}

export function cancelParcel(parcelId, token) {
  return request(`parcels/${encodeURIComponent(parcelId)}/cancel`, {
    method: 'PATCH',
    token,
  });
}

export function extractList(payload, key) {
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.[key])) return payload[key];
  if (Array.isArray(payload)) return payload;
  throw new Error(`The API response did not contain a ${key} list.`);
}
