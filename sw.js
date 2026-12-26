/* 第一题选C · PWA Service Worker
   缓存策略：
   - 应用外壳（HTML / manifest / 图标）：安装时预缓存，页面导航网络优先、离线回退缓存
   - 同源静态资源：缓存优先
   - 跨域图片 / 字体（CG、背景、立绘、字体 CSS）：运行时缓存，最多保留 120 条
   - 音频（含 Range 请求）：不拦截，交给浏览器与网络处理（配音需联网）
*/
const VERSION = 'v10.1';
const SHELL_CACHE = 'diyiti-c-shell-' + VERSION;
const RUNTIME_CACHE = 'diyiti-c-runtime-' + VERSION;
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];
const MAX_RUNTIME = 120;

self.addEventListener('install', function(event){
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(function(cache){ return cache.addAll(SHELL_ASSETS); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){
        return k.indexOf('diyiti-c-') === 0 && k !== SHELL_CACHE && k !== RUNTIME_CACHE;
      }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function trimCache(cacheName, max){
  caches.open(cacheName).then(function(cache){
    return cache.keys().then(function(keys){
      if (keys.length <= max) return;
      var extra = keys.length - max;
      var jobs = [];
      for (var i = 0; i < extra; i++) jobs.push(cache.delete(keys[i]));
      return Promise.all(jobs);
    });
  }).catch(function(){});
}

async function networkFirstNavigation(req){
  try{
    const res = await fetch(req);
    if (res && res.ok){
      caches.open(SHELL_CACHE).then(function(cache){
        cache.put('./index.html', res.clone()).catch(function(){});
      }).catch(function(){});
    }
    return res;
  }catch(e){
    const cached = await caches.match('./index.html') || await caches.match('./');
    if (cached) return cached;
    return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#0c152b;color:#f8f2e2;font-family:serif;display:flex;align-items:center;justify-content:center;height:100vh;text-align:center"><div><h2>离线中</h2><p>请联网后重新打开《第一题选C》。</p></div></body>', {
      status: 503,
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }
}

async function cacheFirst(req){
  const cache = await caches.open(SHELL_CACHE);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try{
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone()).catch(function(){});
    return res;
  }catch(e){
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

async function runtimeCache(req){
  const cache = await caches.open(RUNTIME_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  try{
    const res = await fetch(req);
    if (res && (res.ok || res.type === 'opaque')){
      cache.put(req, res.clone()).catch(function(){});
      trimCache(RUNTIME_CACHE, MAX_RUNTIME);
    }
    return res;
  }catch(e){
    return hit || new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', function(event){
  const req = event.request;
  if (req.method !== 'GET') return;
  // 音频的 Range 分段请求交给浏览器 / 网络，避免缓存到不完整的 206 响应
  if (req.headers.has('range')) return;

  const url = new URL(req.url);
  if (req.mode === 'navigate'){
    event.respondWith(networkFirstNavigation(req));
    return;
  }
  if (url.origin === self.location.origin){
    if (url.pathname.endsWith('/sw.js')) return;
    event.respondWith(cacheFirst(req));
    return;
  }
  // 只对图片与字体做运行时缓存；音频等其它请求直接走网络
  const dest = req.destination;
  if (dest === 'image' || dest === 'style' || dest === 'font'){
    event.respondWith(runtimeCache(req));
  }
});