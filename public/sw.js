// Network-only. Never put private links, sessions or exchange responses in a cache.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const {request}=event
 if(request.mode!=='navigate'||request.method!=='GET'||new URL(request.url).pathname!=='/')return
 event.respondWith(fetch(request).catch(()=>{
   const tr=self.navigator.language?.startsWith('tr')
   return new Response(`<!doctype html><html lang="${tr?'tr':'en'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Snowglobe</title>
   <style>body{display:grid;place-content:center;margin:0 auto;min-height:100svh;background:radial-gradient(ellipse at bottom,#24579c,#09193f);color:white;font:17px/1.5 system-ui;text-align:center}main{padding:26px;max-width:320px}b{font-size:44px}a{display:inline-block;background:#f9354a;color:white;font-weight:bold;padding:13px 25px;text-decoration:none;border-radius:40px}</style>
   <main><b>❄</b><h1>Snowglobe</h1><p>${tr?'Grubunu açmak için internete bağlan.':'Connect to the internet to open your group.'}</p><a href="" onclick="location.reload();return false">${tr?'Tekrar dene':'Try again'}</a></main></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})
 }))
})
