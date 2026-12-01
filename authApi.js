export async function readJson(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Request failed.');
  }

  return data;
}

export function postJson(url, body) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(body),
  }).then(readJson);
}

export async function fetchCurrentUser() {
  const data = await fetch('/api/me', {
    credentials: 'same-origin',
  }).then(readJson);

  return data.user;
}