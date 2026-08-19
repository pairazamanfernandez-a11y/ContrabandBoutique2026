import { getStore } from '@netlify/blobs';

const store = getStore('contraband-boutique');
const key = 'content.json';

function ok(data) {
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}

export default async (req) => {
  if (req.method === 'GET') {
    const data = await store.get(key, { type: 'json' });
    if (!data) return new Response('Not initialized', { status: 404 });
    return ok(data);
  }

  if (req.method === 'POST') {
    const expected = process.env.ADMIN_PASSWORD;
    const provided = req.headers.get('x-admin-password') || '';
    if (!expected || provided !== expected) return new Response('Contraseña incorrecta o ADMIN_PASSWORD no configurada.', { status: 401 });
    const data = await req.json();
    await store.setJSON(key, data);
    return ok({ saved: true });
  }

  return new Response('Method Not Allowed', { status: 405 });
};
