'use strict';
var APP='cutaway',VERSION='2',CACHE=APP+'-shell-v'+VERSION;
var SHELL=['./','index.html','styles.css','app.js','view.js','gears.js','lessons.js','lessons2.js','draw.js','scenes.js','scenes2.js','models.js','three.module.min.js','archivo.woff2','manifest.json','icon.png','LICENSES.txt'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return c.addAll(SHELL.map(function(u){return new Request(u,{cache:'reload'})}));
  }).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(names){
    return Promise.all(names.filter(function(n){
      return n.indexOf(APP+'-shell-')===0&&n!==CACHE;
    }).map(function(n){return caches.delete(n)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  var page=e.request.mode==='navigate'&&!/\.txt$/.test(u.pathname),key=page?'index.html':u.pathname;
  e.respondWith(caches.open(CACHE).then(function(c){
    return c.match(key,{ignoreSearch:true}).then(function(hit){
      var net=fetch(new Request(page?'index.html':u.href,{cache:'no-cache'})).then(function(r){
        if(!r.ok)return r;
        return c.put(key,r.clone()).then(function(){return r});
      });
      if(hit){e.waitUntil(net.catch(function(){}));return hit}
      return net;
    });
  }));
});
