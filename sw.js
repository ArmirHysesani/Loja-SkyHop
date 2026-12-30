const prefix='skyhop-'+self.registration.scope+'-',key=prefix+'2.1.1'
self.addEventListener('install',event=>event.waitUntil(caches.open(key).then(c=>c.addAll(['./','./index.html','./luaj.html','./sfida.html','./personazhet.html','./si-luhet.html','./instalo.html','./install.js','./game.js','./art.js','./style.css','./icon.png','./small.png','./manifest.webmanifest','./sky.webp','./valley.webp','./skyhop.webp','./milo.webp','./friends.webp','./temple.webp','./clouds.webp','./nunito.woff'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
 event.respondWith(fetch(event.request).catch(async()=>{let c=await caches.open(key);return await c.match(event.request,{ignoreSearch:true})||Response.error()}))
})
