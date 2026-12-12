// Serve byte ranges for big media files (video seeking, Safari/iOS playback, lyric jumps).
// Cloudflare Pages answers Range requests with the whole file, so we cut the piece here.
export async function serveRange({ request, env }) {
  const url = new URL(request.url);
  const res = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
  const size = Number(res.headers.get('content-length') || 0);
  const range = request.headers.get('Range');
  const h = new Headers(res.headers);
  h.set('Accept-Ranges', 'bytes');
  h.set('Cache-Control', 'public, max-age=86400');
  h.set('X-Range-In', range ? 'yes' : 'no');
  if (res.status !== 200 || !size || !range) {
    return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers: h });
  }
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === '' && m[2] === '')) {
    return new Response(request.method === 'HEAD' ? null : res.body, { status: 200, headers: h });
  }
  let start, end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) {
    try { res.body && res.body.cancel(); } catch (e) {}
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  h.set('Content-Range', `bytes ${start}-${end}/${size}`);
  h.set('Content-Length', String(end - start + 1));
  if (request.method === 'HEAD') {
    try { res.body && res.body.cancel(); } catch (e) {}
    return new Response(null, { status: 206, headers: h });
  }
  const reader = res.body.getReader();
  let pos = 0;
  const body = new ReadableStream({
    async pull(ctrl) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) { ctrl.close(); return; }
        const a = pos, b = pos + value.length; pos = b;
        if (b <= start) continue;
        const s = Math.max(0, start - a), e = Math.min(value.length, end + 1 - a);
        if (e > s) ctrl.enqueue(value.subarray(s, e));
        if (b > end) { try { await reader.cancel(); } catch (x) {} ctrl.close(); }
        return;
      }
    },
    cancel() { try { reader.cancel(); } catch (e) {} }
  });
  return new Response(body, { status: 206, headers: h });
}
