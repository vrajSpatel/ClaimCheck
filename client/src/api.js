let token = localStorage.getItem('token');

export const hasToken = () => Boolean(token);

export function setToken(value) {
  token = value;
  if (value) localStorage.setItem('token', value);
  else localStorage.removeItem('token');
}

async function request(method, url, body) {
  const isFile = body instanceof FormData;
  const res = await fetch(`/api${url}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && !isFile && { 'Content-Type': 'application/json' }),
    },
    body: isFile ? body : body && JSON.stringify(body),
  });
  if (res.ok) return res;

  if (res.status === 401 && token) {
    setToken(null);
    window.location.assign('/');
  }
  const { error } = await res.json().catch(() => ({}));
  throw new Error(error || 'Could not reach the server');
}

const json = (method) => async (url, body) => {
  const res = await request(method, url, body);
  return res.status === 204 ? null : res.json();
};

export const api = {
  get: json('GET'),
  post: json('POST'),
  put: json('PUT'),
  delete: json('DELETE'),
};

// Files need the sign-in header, so a plain link would not work
export async function openFile(url, downloadName) {
  const res = await request('GET', url);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await res.blob());
  if (downloadName) link.download = downloadName;
  else link.target = '_blank';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
