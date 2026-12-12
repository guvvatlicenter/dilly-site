// Serve byte ranges for big media files (video seeking, Safari/iOS playback, lyric jumps).
// Cloudflare Pages answers Range requests with the whole file, so we cut the piece here.
export async function serveRange({ request, env }) {
  const url = new URL(request.url);
  const res = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
  const range = request.headers.get('Range');
  const h = new Headers(res.headers);
  h.set('Accept-Ranges', 'bytes');
  h.set('Cache-Control', 'public, max-age=86400');
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (res.status !== 200 || !m || (m[1] === '' && m[2] === '')) {
    return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers: h });
  }
  // the asset store streams without a length, so read the file once and slice it
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  let start, end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  h.delete('Content-Encoding');
  h.set('Content-Range', `bytes ${start}-${end}/${size}`);
  h.set('Content-Length', String(end - start + 1));
  return new Response(request.method === 'HEAD' ? null : buf.slice(start, end + 1), { status: 206, headers: h });
}
