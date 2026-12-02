// Public, read-only browser privacy pilot. No bot, no account, no share action.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {chromium}=require(path.join(process.env.RUNNER_TEMP,'gav-pw','node_modules','playwright-core'));
const origin='https://gameaccountvalue.com';
const files=new Set(execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0'));
const games='roblox brawl-stars clash-of-clans clash-royale free-fire genshin-impact pubg-mobile mobile-legends fortnite minecraft'.split(' ');
const cases=[
 {path:'',mobile:false,games},
 {path:'ru/',mobile:true,games},
 {path:'ar/',mobile:true,games},
 {path:'fortnite.html',mobile:false,games:['fortnite']},
 {path:'es/free-fire.html',mobile:true,games:['free-fire']},
 ...'es pt id tr de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split(' ').map((lang,i)=>({path:lang+'/',mobile:i%2===0,games:[games[i%games.length]]}))
];
function fileFor(u){let p=decodeURIComponent(u.pathname).slice(1);if(!p||p.endsWith('/'))p+='index.html';return p}
function sha(b){return crypto.createHash('sha256').update(b).digest('hex')}
async function state(page){return page.evaluate(async()=>{
 const calc=document.querySelector('.value-calc');
 return {game:calc?.dataset.game,price:[...calc.querySelectorAll('.vc-lo,.vc-hi')].map(x=>x.textContent),
   local:localStorage.length,session:sessionStorage.length,
   idb:typeof indexedDB.databases==='function'?(await indexedDB.databases()).length:null,
   cookie:document.cookie.length>0,cacheNames:typeof caches!=='undefined'?(await caches.keys()).length:null,
   credentialFields:document.querySelectorAll('input[type=password],input[type=email],input[autocomplete=current-password],input[autocomplete=new-password]').length,
   typedInputs:calc.querySelectorAll('input:not([type=range]):not([type=radio]):not([type=checkbox]):not([type=hidden]),textarea').length,
   violations:window.__gavPrivacyCsp||[]};
})}
async function check(browser,task){
 const context=await browser.newContext({viewport:task.mobile?{width:390,height:844}:{width:1440,height:900},isMobile:task.mobile,hasTouch:task.mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 let phase='load',requests=0,interactionRequests=0,external=0,nonGet=0,unlisted=0,dynamic=0,websockets=0,setCookie=0,errors=0,failedResponses=0,exercised=0;
 const pending=[];
 let sourceMatch=false,finalState=null;
 await context.addInitScript(()=>{
   const seen=[];
   Object.defineProperty(window,'__gavPrivacyCsp',{value:seen});
   document.addEventListener('securitypolicyviolation',e=>{
     // Never publish URLs, query strings, or values.
     const external=/^https?:/i.test(e.blockedURI)&&(()=>{try{return new URL(e.blockedURI).origin!==location.origin}catch{return true}})();
     seen.push({directive:e.effectiveDirective,external});
   });
 });
 await context.route('**/*',async route=>{
   const r=route.request(),u=new URL(r.url());
   requests++;if(phase==='interaction')interactionRequests++;
   if(u.origin!==origin){external++;return route.abort()}
   if(r.method()!=='GET'){nonGet++;return route.abort()}
   if(['xhr','fetch','eventsource','ping','websocket'].includes(r.resourceType())){dynamic++;return route.abort()}
   const p=fileFor(u);
   if(p.split('/').some(x=>x.startsWith('.'))||!files.has(p)){unlisted++;return route.abort()}
   // Only known version parameters for static assets, never arbitrary form/query data.
   if(u.search&&!/^\?v=[A-Za-z0-9._-]{1,40}$/.test(u.search)){unlisted++;return route.abort()}
   return route.continue();
 });
 await context.routeWebSocket('**/*',ws=>{websockets++;ws.close()});
 context.on('response',r=>{
   if(r.status()>=400)failedResponses++;
   pending.push(r.headersArray().then(h=>{setCookie+=h.filter(x=>x.name.toLowerCase()==='set-cookie').length},()=>{errors++}));
 });
 const page=await context.newPage();
 page.setDefaultTimeout(6000);
 page.on('pageerror',()=>errors++);
 let failure=null;
 try{
   const response=await page.goto(origin+'/'+task.path,{waitUntil:'load',timeout:30000});
   assert.equal(response.status(),200,'document status');
   assert.equal(page.url(),origin+'/'+task.path,'document URL');
   sourceMatch=sha(await response.body())===sha(fs.readFileSync(fileFor(new URL(page.url()))));
   await page.waitForFunction(()=>window.GAVCalc&&document.querySelector('.value-calc .vc-field input'));
   await page.waitForTimeout(700);
   phase='interaction';
   for(const game of task.games){
     if(task.path.endsWith('/')||!task.path){
       const tile=page.locator('.g-pick-btn[data-g="'+game+'"]');
       if(task.mobile)await tile.tap();else await tile.click();
       assert.equal(await tile.getAttribute('aria-pressed'),'true','game selected');
     }
     const calc=page.locator('.value-calc').first();
     assert.equal(await calc.getAttribute('data-game'),game);
     const before=await state(page);
     const sliders=calc.locator('input[type=range]');
     for(let i=0;i<await sliders.count();i++)await sliders.nth(i).press('End');
     const radios=calc.locator('.vc-choice-tiles');
     for(let i=0;i<await radios.count();i++)await radios.nth(i).locator('label').last().click();
     const boxes=calc.locator('input[type=checkbox]');
     if(await boxes.count()){
       const id=await boxes.first().getAttribute('id');
       await calc.locator('label[for="'+id+'"]').click();
     }
     assert.notDeepEqual((await state(page)).price,before.price,'valuation changes');
     await calc.locator('.g-reset').click();
     assert.deepEqual((await state(page)).price,before.price,'reset');
     exercised++;
   }
   await page.waitForTimeout(1200);
   finalState=await state(page);
 }catch(e){failure=e.name||'Error'}
 finally{
   await Promise.allSettled(pending);
   const cookieCount=(await context.cookies()).length;
   const cspExternal=(finalState?.violations||[]).filter(x=>x.external).length;
   const pass=!failure&&sourceMatch&&exercised===task.games.length&&!external&&!nonGet&&!dynamic&&!unlisted&&!websockets&&!setCookie&&!cookieCount&&!cspExternal&&!errors&&!failedResponses&&finalState&&finalState.local===0&&finalState.session===0&&finalState.idb===0&&!finalState.cookie&&!finalState.credentialFields&&!finalState.typedInputs;
   const row={kind:'privacy-case',path:'/'+task.path,mobile:task.mobile,sourceMatch,exercised,requests,interactionRequests,external,nonGet,unlisted,dynamic,websockets,setCookie,cookieCount,cspExternal,errors,failedResponses,storage:finalState?{local:finalState.local,session:finalState.session,idb:finalState.idb,cacheNames:finalState.cacheNames,documentCookie:finalState.cookie,credentialFields:finalState.credentialFields,typedInputs:finalState.typedInputs,cspViolations:finalState.violations.length}:null,failure,pass:!!pass};
   console.log(JSON.stringify(row));
   await context.close();return row;
 }
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 const rows=[];
 try{for(const task of cases)rows.push(await check(browser,task))}
 finally{await browser.close()}
 console.log(JSON.stringify({kind:'privacy-summary',mode:'live-chromium-service-workers-blocked',pages:rows.length,scenarios:rows.reduce((n,r)=>n+r.exercised,0),passed:rows.filter(r=>r.pass).length,failed:rows.filter(r=>!r.pass).length,externalAttempts:rows.reduce((n,r)=>n+r.external+r.cspExternal,0),dynamicAttempts:rows.reduce((n,r)=>n+r.dynamic,0),cookies:rows.reduce((n,r)=>n+r.cookieCount,0),setCookieHeaders:rows.reduce((n,r)=>n+r.setCookie,0),sourceMatches:rows.filter(r=>r.sourceMatch).length}));
 if(rows.some(r=>!r.pass)||rows.reduce((n,r)=>n+r.exercised,0)!==cases.reduce((n,t)=>n+t.games.length,0))process.exitCode=1;
})().catch(e=>{console.error(e.name);process.exitCode=1});
