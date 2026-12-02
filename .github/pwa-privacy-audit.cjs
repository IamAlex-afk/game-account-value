// Live Chromium PWA/privacy checks, using synthetic calculator inputs only.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require(path.join(process.env.RUNNER_TEMP,'gav-pw','node_modules','playwright-core'));
const origin='https://gameaccountvalue.com';
const cacheMatch=fs.readFileSync('sw.js','utf8').match(/\bconst CACHE\s*=\s*['"]([^'"]+)['"]/);
assert.ok(cacheMatch,'service worker cache name');
const cacheName=cacheMatch[1];
const files=new Set(execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0'));
const cases=[{url:'/',game:'roblox',mobile:false},{url:'/ru/fortnite.html',game:'fortnite',mobile:true}];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function fileFor(u){let p=decodeURIComponent(u.pathname).slice(1);return !p||p.endsWith('/')?p+'index.html':p}
function staticUrl(url){
 const u=new URL(url),p=fileFor(u);
 return u.origin===origin&&!p.split('/').some(x=>x.startsWith('.'))&&files.has(p)&&(!u.search||/^\?v=[A-Za-z0-9._-]{1,40}$/.test(u.search));
}
function unsafe(r){
 const u=new URL(r.url());
 return u.origin!==origin?'external':r.method()!=='GET'?'nonGet':!staticUrl(r.url())?'unlisted':(!r.serviceWorker()&&['xhr','fetch','eventsource','ping','websocket'].includes(r.resourceType()))?'dynamic':null;
}
async function inspect(page){
 return page.evaluate(async expectedCache=>{
   const calc=document.querySelector('.value-calc');
   const prices=()=>[...calc.querySelectorAll('.vc-lo,.vc-hi')].map(x=>x.textContent);
   const localKeys=Object.keys(localStorage),sessionKeys=Object.keys(sessionStorage);
   const names=await caches.keys(),cached=[];
   for(const name of names)for(const r of await (await caches.open(name)).keys())cached.push(r.url);
   return {game:calc?.dataset.game,price:prices(),localCount:localKeys.length,sessionCount:sessionKeys.length,
    unexpectedStorage:localKeys.filter(k=>k!=='gavMotion'||!['on','off'].includes(localStorage.getItem(k))).length+
       sessionKeys.filter(k=>k!=='gavPhone'||!/^[0-5]$/.test(sessionStorage.getItem(k))).length,
    preference:localStorage.getItem('gavMotion')==='off',phoneStored:sessionStorage.getItem('gavPhone')!==null,
    idb:typeof indexedDB.databases==='function'?(await indexedDB.databases()).length:null,
    cookie:document.cookie.length>0,cacheCount:names.length,cacheNamesExpected:names.every(n=>n===expectedCache),cached,
    controller:!!navigator.serviceWorker.controller,
    credentialFields:document.querySelectorAll('input[type=password],input[type=email],input[autocomplete=current-password],input[autocomplete=new-password]').length,
    typedInputs:calc.querySelectorAll('input:not([type=range]):not([type=radio]):not([type=checkbox]):not([type=hidden]),textarea').length};
 },cacheName);
}
async function calculate(page,task){
 if(task.url==='/'){
   const tile=page.locator('.g-pick-btn[data-g="'+task.game+'"]');
   await tile.click();
 }
 const calc=page.locator('.value-calc').first();
 await page.waitForFunction(()=>window.GAVCalc&&document.querySelector('.value-calc .vc-field input'));
 assert.equal(await calc.getAttribute('data-game'),task.game);
 const before=await inspect(page);
 const sliders=calc.locator('input[type=range]');
 for(let i=0;i<await sliders.count();i++)await sliders.nth(i).press('End');
 const radios=calc.locator('.vc-choice-tiles');
 for(let i=0;i<await radios.count();i++)await radios.nth(i).locator('label').last().click();
 const boxes=calc.locator('input[type=checkbox]');
 if(await boxes.count()){
   const id=await boxes.first().getAttribute('id');
   await calc.locator('label[for="'+id+'"]').click();
 }
 await page.waitForFunction(old=>JSON.stringify([...document.querySelector('.value-calc').querySelectorAll('.vc-lo,.vc-hi')].map(x=>x.textContent))!==JSON.stringify(old),before.price);
 await calc.locator('.g-reset').click();
 await page.waitForFunction(old=>JSON.stringify([...document.querySelector('.value-calc').querySelectorAll('.vc-lo,.vc-hi')].map(x=>x.textContent))===JSON.stringify(old),before.price);
}
async function check(browser,task){
 const context=await browser.newContext({viewport:task.mobile?{width:390,height:844}:{width:1440,height:900},isMobile:task.mobile,hasTouch:task.mobile,reducedMotion:'no-preference',serviceWorkers:'allow'});
 let stage='online',requests=0,workerRequests=0,external=0,nonGet=0,unlisted=0,dynamic=0,websockets=0,setCookie=0,errors=0,failedResponses=0,headerErrors=0,offlineAttempts=0;
 let failure=null,sourceMatch=false,offlineMatch=false,offlineFromWorker=false,preferencePersisted=false,onlineCalc=false,offlineCalc=false,snapshot=null;
 const pending=[];
 await context.addInitScript(()=>{
   window.__gavExternalCsp=0;
   document.addEventListener('securitypolicyviolation',e=>{
     if(/^https?:/i.test(e.blockedURI)&&new URL(e.blockedURI).origin!==location.origin)window.__gavExternalCsp++;
   });
 });
 context.on('request',r=>{
   requests++;if(r.serviceWorker())workerRequests++;
   if(stage==='offline')offlineAttempts++;
   const reason=unsafe(r);
   if(reason==='external')external++;
   if(reason==='nonGet')nonGet++;
   if(reason==='unlisted')unlisted++;
   if(reason==='dynamic')dynamic++;
 });
 await context.route('**/*',route=>unsafe(route.request())?route.abort():route.continue());
 await context.routeWebSocket('**/*',ws=>{websockets++;ws.close()});
 context.on('response',r=>{
   if(stage==='online'&&r.status()>=400)failedResponses++;
   pending.push(r.headersArray().then(h=>{setCookie+=h.filter(x=>x.name.toLowerCase()==='set-cookie').length},()=>{headerErrors++}));
 });
 const page=await context.newPage();
 page.setDefaultTimeout(8000);
 page.on('pageerror',()=>errors++);
 let externalCsp=0,phoneStored=false;
 try{
   const response=await page.goto(origin+task.url,{waitUntil:'load',timeout:30000});
   assert.equal(response.status(),200);
   const expected=sha(fs.readFileSync(fileFor(new URL(origin+task.url))));
   sourceMatch=sha(await response.body())===expected;
   assert.ok(sourceMatch,'deployed document matches checkout');
   await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,{},{timeout:30000});
   await page.reload({waitUntil:'load',timeout:30000});
   await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
   await calculate(page,task);onlineCalc=true;
   const motion=page.locator('.gav-motion');
   await motion.click();
   assert.equal(await motion.getAttribute('aria-pressed'),'true');
   let first=await inspect(page);
   assert.ok(first.preference);
   assert.equal(first.unexpectedStorage,0);
   phoneStored=first.phoneStored;
   externalCsp+=await page.evaluate(()=>window.__gavExternalCsp);
   await page.reload({waitUntil:'load',timeout:30000});
   await page.waitForFunction(()=>document.querySelector('.gav-motion')?.getAttribute('aria-pressed')==='true');
   preferencePersisted=(await inspect(page)).preference;
   assert.ok(preferencePersisted);
   await page.waitForFunction(async expectedCache=>{
     if(!(await caches.keys()).includes(expectedCache))return false;
     const c=await caches.open(expectedCache);
     return !!(await c.match(location.href,{ignoreSearch:true}));
   },cacheName,{timeout:15000});
   await page.waitForTimeout(800);
   externalCsp+=await page.evaluate(()=>window.__gavExternalCsp);
   stage='offline';
   await context.setOffline(true);
   const offlineResponse=await page.reload({waitUntil:'load',timeout:30000});
   assert.equal(offlineResponse.status(),200);
   offlineFromWorker=offlineResponse.fromServiceWorker();
   offlineMatch=sha(await offlineResponse.body())===expected;
   assert.ok(offlineFromWorker&&offlineMatch,'offline page from service worker matches checkout');
   await calculate(page,task);offlineCalc=true;
   snapshot=await inspect(page);
   externalCsp+=await page.evaluate(()=>window.__gavExternalCsp);
 }catch(e){failure=e.name||'Error'}
 finally{
   await Promise.allSettled(pending);
   const cookieCount=(await context.cookies()).length;
   const unexpectedCached=snapshot?snapshot.cached.filter(u=>!staticUrl(u)).length:null;
   const pass=!failure&&sourceMatch&&onlineCalc&&offlineCalc&&offlineFromWorker&&offlineMatch&&preferencePersisted&&workerRequests>0&&!external&&!nonGet&&!unlisted&&!dynamic&&!websockets&&!setCookie&&!cookieCount&&!errors&&!failedResponses&&!headerErrors&&!externalCsp&&snapshot&&snapshot.unexpectedStorage===0&&snapshot.idb===0&&!snapshot.cookie&&!snapshot.credentialFields&&!snapshot.typedInputs&&snapshot.cacheCount>0&&snapshot.cacheNamesExpected&&unexpectedCached===0;
   // Only counts and booleans, never storage values, URLs of unexpected requests, or headers.
   const row={kind:'pwa-privacy-case',path:task.url,mobile:task.mobile,sourceMatch,onlineCalc,offlineCalc,offlineFromWorker,offlineMatch,preferencePersisted,phoneStored,requests,workerRequests,offlineAttempts,external,nonGet,unlisted,dynamic,websockets,setCookie,cookieCount,errors,failedResponses,headerErrors,externalCsp,cacheEntries:snapshot?.cached.length??null,unexpectedCached,unexpectedStorage:snapshot?.unexpectedStorage??null,idb:snapshot?.idb??null,pass:!!pass,failure};
   console.log(JSON.stringify(row));
   await context.close();return row;
 }
}
(async()=>{
 const browser=await chromium.launch({headless:true}),rows=[];
 try{for(const task of cases)rows.push(await check(browser,task))}
 finally{await browser.close()}
 console.log(JSON.stringify({kind:'pwa-privacy-summary',pages:rows.length,passed:rows.filter(r=>r.pass).length,failed:rows.filter(r=>!r.pass).length,offlineCalculators:rows.filter(r=>r.offlineCalc).length,workerRequests:rows.reduce((n,r)=>n+r.workerRequests,0),externalAttempts:rows.reduce((n,r)=>n+r.external+r.externalCsp,0),cookies:rows.reduce((n,r)=>n+r.cookieCount,0)}));
 if(rows.length!==cases.length||rows.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e.name);process.exitCode=1});
