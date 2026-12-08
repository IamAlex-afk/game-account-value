// Read-only local browser smoke test for all localized Trust Center pages.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {chromium}=require(path.join(process.env.RUNNER_TEMP,'gav-pw','node_modules','playwright-core'));
const origin='https://gameaccountvalue.com';
const langs='en ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split(' ');
const files=new Set(execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0'));
(async()=>{
 const browser=await chromium.launch({headless:true});
 let passed=0;
 try{
  for(const width of [375,1440]){
   const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'});
   let unexpected=0;
   await context.route('**/*',route=>{
    const req=route.request(),u=new URL(req.url()),p=decodeURIComponent(u.pathname).slice(1);
    if(u.origin!==origin||req.method()!=='GET'||!files.has(p)||p.startsWith('.')){unexpected++;return route.abort()}
    return route.fulfill({path:path.resolve(p)});
   });
   const page=await context.newPage();
   let errors=0;page.on('pageerror',()=>errors++);
   for(const l of langs){
    const p=(l==='en'?'':l+'/')+'trust.html';
    const res=await page.goto(origin+'/'+p,{waitUntil:'load',timeout:15000});
    assert.equal(res.status(),200,p);
    assert.equal(await page.locator('html').getAttribute('lang'),l,p);
    if(l==='ar')assert.equal(await page.locator('html').getAttribute('dir'),'rtl');
    assert.equal(await page.locator('h1').count(),1,p);
    const pol=JSON.parse(require('node:fs').readFileSync(path.join(__dirname,'index-policy.json'),'utf8'));const ix=x=>pol.index_languages.includes(x)||(pol.index_pages[x]||[]).includes('trust.html');assert.equal(await page.locator('head link[hreflang]').count(),ix(l)?langs.filter(ix).length+1:0,p);assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),ix(l)?'index, follow':'noindex, follow',p);
    assert.equal(await page.locator('.trust-langs a').count(),23,p);
    assert.ok(await page.locator('h1').isVisible(),p);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
    assert.ok(!overflow,p+' horizontal overflow at '+width);
    assert.equal(await page.locator('script[src]').count(),0,p);
    assert.equal(unexpected,0,p+' unexpected request');
    assert.equal(errors,0,p+' browser error');
    passed++;
   }
   await context.close();
  }
 }finally{await browser.close()}
 assert.equal(passed,48);
 console.log(JSON.stringify({kind:'trust-browser-summary',pages:24,viewports:[375,1440],passed,failed:0}));
})().catch(e=>{console.error(e);process.exitCode=1});
