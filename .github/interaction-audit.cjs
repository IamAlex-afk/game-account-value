// Normal-motion regressions: stale price after a quick game switch, shared price,
// overlapping or off-screen phone menus, clipped section tabs, offline screen.
// Serves only local files; never contacts production.
'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(path.join(process.env.RUNNER_TEMP,'gav-pw','node_modules','playwright-core'));
const origin='https://gameaccountvalue.com',root=process.cwd();
const langs='en ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split(' ');
const home=l=>origin+'/'+(l==='en'?'':l+'/');
const failures=[];let checks=0;
function check(name,ok,info){checks++;if(!ok){failures.push(name);console.log(JSON.stringify({kind:'interaction-fail',name,info}));}}
async function serve(c,state){
  await c.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(state?.offline||u.origin!==origin)return route.abort();
    let p=decodeURIComponent(u.pathname).slice(1);if(!p||p.endsWith('/'))p+='index.html';
    const f=path.join(root,p);
    if(p.split('/').some(x=>x.startsWith('.'))||!fs.existsSync(f))return route.fulfill({status:404,body:''});
    return route.fulfill({path:f});
  });
}
async function calculator(browser){
  const c=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
  await serve(c);const page=await c.newPage();await page.goto(home('en'));
  await page.waitForFunction(()=>window.GAVCalc&&document.querySelector('#vc-home .vc-field input'));
  const r=await page.evaluate(async()=>{
    const wait=ms=>new Promise(f=>setTimeout(f,ms)),frames=()=>new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(f)))),root=document.querySelector('#vc-home'),sw=root.querySelector('.vc-switcher');
    const shown=()=>['.vc-lo','.vc-hi'].map(s=>root.querySelector(s).textContent).join(' – ');
    const pick=g=>{sw.value=g;sw.dispatchEvent(new Event('change'));};
    const max=()=>root.querySelectorAll('.vc-sliders input[type=range]').forEach(i=>{i.value=i.max;i.dispatchEvent(new Event('input',{bubbles:true}));});
    let shared='';Object.defineProperty(navigator,'share',{configurable:true,value:d=>{shared=d.text;return Promise.resolve();}});
    const btn=root.querySelector('.vc-share-btn'),games=GAVCalc.GAME_ORDER,start={},rows=[];
    for(const g of games){pick(g);await wait(300);await frames();start[g]=shown();}
    for(let i=0;i<games.length;i++){
      const from=games[i],to=games[(i+1)%games.length];
      pick(from);max();btn.click();const quick=shared;await wait(700);await frames();const final=shown();
      pick(from);max();await wait(40);pick(to);btn.click();const sharedTo=shared;await wait(600);await frames();
      rows.push({from,to,quickOk:quick.endsWith(': '+final),switchOk:shown()===start[to],sharedOk:sharedTo.endsWith(': '+start[to])});
    }
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.resolve()}});
    const label=btn.textContent;btn.click();await wait(50);const copied=btn.textContent;btn.click();await wait(2000);
    return {rows,label,copied,after:btn.textContent};
  });
  for(const x of r.rows){check('share while animating '+x.from,x.quickOk,x);check('switch '+x.from+' to '+x.to,x.switchOk,x);check('share after switch to '+x.to,x.sharedOk,x);}
  check('copy label returns after a double tap',r.copied!==r.label&&r.after===r.label,r);
  await c.close();
}
async function phone(browser,lang,width,motion){
  const c=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true,reducedMotion:motion,serviceWorkers:'block'});
  await serve(c);const page=await c.newPage();await page.goto(home(lang),{waitUntil:'load'});
  const r=await page.evaluate(async()=>{
    const wait=ms=>new Promise(f=>setTimeout(f,ms)),nav=document.querySelector('nav:not(.crumbs)'),w=document.documentElement.clientWidth;
    nav.querySelector('.nav-burger').click();const out=[];
    for(const sel of nav.querySelectorAll('.lang-selector')){
      sel.querySelector('.lang-btn').click();await wait(400);   // after any CSS animation has ended
      const m=sel.querySelector('.lang-dropdown'),b=m.getBoundingClientRect();
      const covered=[...m.querySelectorAll('a')].filter(a=>{const q=a.getBoundingClientRect(),x=q.left+q.width/2,y=q.top+q.height/2,mb=m.getBoundingClientRect();
        if(y<mb.top||y>mb.bottom||y>innerHeight||y<0)return false;const h=document.elementFromPoint(x,y);return !h||!a.contains(h);}).length;
      out.push({id:m.id,open:nav.querySelectorAll('.lang-selector.open').length,left:b.left,right:b.right,covered,wide:m.scrollWidth-m.clientWidth});
    }
    return {w,out};
  });
  for(const m of r.out)check(`menu ${lang} ${width} ${motion} ${m.id}`,m.open===1&&m.left>=0&&m.right<=r.w&&!m.covered&&m.wide<=0,m);
  await page.goto(home(lang)+'pubg-mobile.html',{waitUntil:'load'});
  const tabs=await page.evaluate(()=>[...document.querySelectorAll('.section-nav a')].filter(a=>a.scrollWidth>a.clientWidth+1||a.getBoundingClientRect().right>document.documentElement.clientWidth||a.getBoundingClientRect().left<0).map(a=>a.textContent));
  check(`section tabs ${lang} ${width} ${motion}`,!tabs.length,tabs);
  await c.close();
}
async function offline(browser){
  const state={offline:false},c=await browser.newContext({viewport:{width:390,height:800}});
  await serve(c,state);const page=await c.newPage();await page.goto(origin+'/ru/fortnite.html?utm=x');
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForTimeout(500);
  const keys=await page.evaluate(async()=>{const o=[];for(const n of await caches.keys())for(const r of await (await caches.open(n)).keys())o.push(r.url);return o;});
  check('page address cached without its query',keys.some(k=>k.endsWith('/ru/fortnite.html'))&&!keys.some(k=>k.includes('utm=')),keys);
  state.offline=true;
  await page.goto(origin+'/ru/pubg-mobile.html');const h=await page.evaluate(()=>[document.documentElement.lang,document.querySelector('h1').textContent]);
  check('unsaved page offline speaks its language',h[0]==='ru'&&h[1]==='Нет интернета',h);
  await page.goto(origin+'/ru/fortnite.html');check('saved page still works offline',await page.evaluate(()=>!!document.querySelector('.value-calc .vc-field input')));
  await c.close();
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  const phones=langs.flatMap(l=>[320,360,414].flatMap(w=>['reduce','no-preference'].map(m=>[l,w,m])));
  const worker=async()=>{for(let t;(t=phones.shift());)await phone(browser,...t);};
  await Promise.all([calculator(browser),offline(browser),worker(),worker(),worker(),worker(),worker(),worker()]);
  await browser.close();
  console.log(JSON.stringify({kind:'interaction-summary',checks,failed:failures.length}));
  assert.equal(failures.length,0);
})().catch(e=>{console.error(String(e));process.exit(1);});
