'use strict';
/* Giữ game trong máy để chơi khi mất mạng. FILES do make-web.mjs điền: đường dẫn -> mã nội dung; bản mới chỉ tải file đã đổi.
   Model nghe giọng không cất ở đây: vosk.js tự giữ một bản đã giải nén trong IndexedDB. */
const FILES = __FILES__;
const STORE = 'tank-talk';
const key = (p) => new URL(`${p}?h=${FILES[p]}`, registration.scope).href;
const later = (p) => p.startsWith('audio/') || p === 'vocab.txt' || p === 'vosk.js';
async function hash(buf) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join(''); }
// Máy chủ có thể còn trả file cũ vài phút sau khi đăng: sai mã thì không cất
async function grab(c, p) {
  const r = await fetch(key(p), { cache: 'no-cache' }); if (!r.ok) throw new Error(`${r.status} ${p}`);
  if (await hash(await r.clone().arrayBuffer()) !== FILES[p]) throw new Error(`stale ${p}`);
  await c.put(key(p), r);
}
async function fill(list) {
  const c = await caches.open(STORE), have = new Set((await c.keys()).map((r) => r.url)), left = list.filter((p) => !have.has(key(p))); let bad = null;
  await Promise.all(Array.from({ length: 8 }, async () => { while (left.length) { const p = left.shift(); try { await grab(c, p); } catch (e) { bad = e; } } }));
  if (bad) throw bad;
}
addEventListener('install', (e) => e.waitUntil(fill(Object.keys(FILES).filter((p) => !later(p))).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil((async () => {
  const c = await caches.open(STORE), want = new Set(Object.keys(FILES).map(key));
  for (const r of await c.keys()) if (!want.has(r.url)) await c.delete(r);
  await clients.claim();
})()));
addEventListener('message', (e) => { if (e.data === 'fill') e.waitUntil(fill(Object.keys(FILES)).catch(() => {})); });
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(registration.scope)) return;
  const p = u.href.slice(registration.scope.length).replace(/[?#].*$/, '') || 'index.html'; if (!Object.hasOwn(FILES, p)) return;
  e.respondWith((async () => {
    const c = await caches.open(STORE); let r = await c.match(key(p));
    if (!r) { try { await grab(c, p); r = await c.match(key(p)); } catch { return fetch(e.request); } }
    return r;
  })());
});
