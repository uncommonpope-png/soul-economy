/* Lane E #20 service worker — deploy at living-office-v12/sw.js (scope = whole world).
   Precache ONLY shell+shop (never 200MB media). Runtime: cache-first images/GLB,
   network-first HTML so a push is never masked. Version bump = cache purge. */
var V='bp-v12-lane-e-1',SHELL=V+'-shell',RUNTIME=V+'-runtime',MAX=220;
var PRECACHE=['./','./index.html','./shop/','./shop/catalog.json','./sitemap.xml'];
self.addEventListener('install',function(e){e.waitUntil(
 caches.open(SHELL).then(function(c){return c.addAll(PRECACHE)}).then(function(){return self.skipWaiting()}));});
self.addEventListener('activate',function(e){e.waitUntil(
 caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf(V)!==0})
  .map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));});
function trim(name){caches.open(name).then(function(c){c.keys().then(function(ks){
 if(ks.length>MAX)ks.slice(0,ks.length-MAX).forEach(function(r){c.delete(r)});});});}
self.addEventListener('fetch',function(e){
 var u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin)return; /* Stripe etc: untouched */
 if(u.pathname.indexOf('/media/')>-1)return; /* theater video: never cache */
 var isHTML=e.request.mode==='navigate'||u.pathname.endsWith('.html')||u.pathname.endsWith('/');
 if(isHTML){e.respondWith(fetch(e.request).then(function(r){
   var copy=r.clone();caches.open(SHELL).then(function(c){c.put(e.request,copy)});return r;
  }).catch(function(){return caches.match(e.request).then(function(m){return m||caches.match('./shop/')})}));return;}
 if(/\.(webp|jpg|png|glb|js|css|json)$/.test(u.pathname)){
  e.respondWith(caches.match(e.request).then(function(m){
   var net=fetch(e.request).then(function(r){if(r.ok){var copy=r.clone();
     caches.open(RUNTIME).then(function(c){c.put(e.request,copy);trim(RUNTIME)});}return r;});
   return m||net;}));}
});
