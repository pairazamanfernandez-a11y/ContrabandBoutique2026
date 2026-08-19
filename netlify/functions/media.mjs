import { getStore } from '@netlify/blobs';

const store = getStore('contraband-boutique-media');

export default async (req) => {
  if (req.method === 'POST') {
    const expected = process.env.ADMIN_PASSWORD;
    const provided = req.headers.get('x-admin-password') || '';
    if (!expected || provided !== expected) return new Response('No autorizado.', { status: 401 });
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return new Response('Archivo no recibido.', { status: 400 });
    if (!file.type.startsWith('image/')) return new Response('Solo se permiten imágenes.', { status: 400 });
    if (file.size > 8 * 1024 * 1024) return new Response('La imagen supera 8 MB.', { status: 413 });
    const key = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
    await store.set(key, file, { metadata: { contentType: file.type, name: file.name } });
    return Response.json({ key, url: `/.netlify/functions/media?key=${encodeURIComponent(key)}` });
  }

  if (req.method === 'GET') {
    const key = new URL(req.url).searchParams.get('key');
    if (!key) return new Response('Falta key.', { status: 400 });
    const item = await store.getWithMetadata(key, { type: 'blob' });
    if (!item) return new Response('Imagen no encontrada.', { status: 404 });
    const type = item.metadata?.contentType || 'application/octet-stream';
    return new Response(item.data, { headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  }

  return new Response('Method Not Allowed', { status: 405 });
};
