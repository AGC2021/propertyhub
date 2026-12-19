const BASE = import.meta.env.VITE_API_URL || '';

export function getToken() {
  return localStorage.getItem('ph_token');
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body && !form) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + '/api' + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  const isJson = res.headers.get('content-type')?.includes('json');
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) throw new Error((isJson && data.error) || 'Request failed');
  return data;
}

export async function openPdf(path) {
  const res = await fetch(BASE + '/api' + path, { headers: { Authorization: 'Bearer ' + getToken() } });
  if (!res.ok) throw new Error('Could not generate PDF');
  const url = URL.createObjectURL(await res.blob());
  window.open(url, '_blank');
}

export const mediaUrl = (u) => (u?.startsWith('http') ? u : BASE + u);
export const inr = (n) => (n == null || n === '' ? '-' : '₹' + Number(n).toLocaleString('en-IN'));
export const label = (s) => (s ? String(s).replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '-');
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '-');

export async function downloadFile(path, fallbackName) {
  const res = await fetch(BASE + '/api' + path, { headers: getToken() ? { Authorization: 'Bearer ' + getToken() } : {} });
  if (!res.ok) throw new Error('Download failed');
  const name = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '')?.[1] || fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
