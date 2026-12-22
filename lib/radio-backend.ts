import 'server-only';

function getBackendConfig() {
  const rawUrl = process.env.RADIO_BACKEND_URL || 'https://rieng-event-tickets.johnwakaba146.workers.dev';
  const token = process.env.RADIO_BACKEND_TOKEN;
  if (!token) throw new Error('Radio Cloudflare backend is not configured. Set RADIO_BACKEND_TOKEN on the server.');
  const baseUrl = new URL(rawUrl);
  if (baseUrl.protocol !== 'https:') throw new Error('Radio backend must use HTTPS.');
  return { baseUrl: baseUrl.origin, token };
}

export function radioBackendUrl(path: string) {
  const { baseUrl } = getBackendConfig();
  if (!path.startsWith('/')) throw new Error('Backend path must be absolute.');
  return new URL(path, baseUrl).toString();
}

export function hasRadioBackend() {
  return Boolean(process.env.RADIO_BACKEND_TOKEN);
}

export async function radioBackendFetch(path: string, init: RequestInit = {}) {
  const { token } = getBackendConfig();
  const headers = new Headers(init.headers);
  headers.set('x-radio-backend-token', token);
  return fetch(radioBackendUrl(path), { ...init, headers, cache: 'no-store' });
}

export function radioBackendSupabaseConfig() {
  const { baseUrl, token } = getBackendConfig();
  const proxyFetch: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    const headers = new Headers(request.headers);
    headers.set('x-radio-backend-token', token);
    headers.delete('apikey');
    headers.delete('authorization');
    return fetch(new Request(request, { headers, cache: 'no-store' }));
  };
  return { url: `${baseUrl}/supabase`, key: 'radio-cloudflare-service-proxy', fetch: proxyFetch };
}

export async function paystackFetch(path: string, init: RequestInit = {}) {
  // Prefer the existing server-side Vercel secret when present. The Worker
  // remains a fallback for deployments that keep Paystack credentials there.
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (secret) {
    const headers = new Headers(init.headers);
    headers.set('authorization', `Bearer ${secret}`);
    return fetch(new URL(path, 'https://api.paystack.co'), {
      ...init,
      headers,
      cache: 'no-store',
    });
  }

  if (hasRadioBackend()) {
    const workerPath = path === '/transaction/initialize'
      ? '/paystack/initialize'
      : path.replace(/^\/transaction\/verify\//, '/paystack/verify/');
    return radioBackendFetch(workerPath, init);
  }

  throw new Error('Paystack is not configured. Set PAYSTACK_SECRET_KEY on the server or configure it in the Cloudflare Worker.');
}
