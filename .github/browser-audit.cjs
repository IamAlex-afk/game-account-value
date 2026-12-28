// Browser pilot: serve only tracked local files; never contact production.
'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {chromium} = require(path.join(process.env.RUNNER_TEMP, 'gav-pw', 'node_modules', 'playwright-core'));
const origin = 'https://gameaccountvalue.com';
const root = process.cwd();
const tracked = new Set(execFileSync('git', ['ls-files','-z'], {encoding:'utf8'}).split('\0'));
const langs = 'en ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split(' ');
const games = 'roblox brawl-stars clash-of-clans clash-royale free-fire genshin-impact pubg-mobile mobile-legends fortnite minecraft'.split(' ');
const results = [];
function url(lang, game) { return origin + '/' + (lang === 'en' ? '' : lang + '/') + (game ? game + '.html' : ''); }
function record(row) { results.push(row); console.log(JSON.stringify({kind:'browser-case', ...row})); }
async function verify(page, game) {
  return page.evaluate(id => {
    const root = document.querySelector('.value-calc');
    const c = window.GAVCalc.GAMES[id];
    const state = {};
    const byId = key => document.getElementById(root.id + '-' + key);
    for (const s of c.sliders || []) state[s.key] = Number(byId(s.key).value);
    for (const q of c.choices || []) state[q.key] = root.querySelector('input[name="' + root.id + '-' + q.key + '"]:checked').value;
    for (const b of c.checkboxes || []) state[b.key] = byId('cb-' + b.key).checked;
    const range = c.compute(state,c.score(state));
    const expected = range.map(window.GAVCalc.formatMoney);
    const actual = ['.vc-lo','.vc-hi'].map(s => root.querySelector(s).textContent);
    return {expected, actual, state, game:root.dataset.game, controls:root.querySelectorAll('.vc-sliders input').length};
  },game);
}
async function checkCalculator(page, game) {
  const calc = page.locator('.value-calc').first();
  await page.waitForFunction(() => window.GAVCalc && document.querySelector('.value-calc .vc-field input'));
  const scope = calc.locator('.vc-model-scope');
  const expectedScope = await page.evaluate(id => window.GAVCalc.GAMES[id].scope || '', game);
  if (expectedScope) {
    assert.equal(await scope.count(), 1, 'one localized model scope');
    assert.equal(await scope.textContent(), expectedScope);
    assert.ok(await scope.isVisible(), 'model scope visible');
    const scopeId = await scope.getAttribute('id');
    for (const input of await calc.locator('input[type=range]').all()) assert.equal(await input.getAttribute('aria-describedby'), scopeId);
  } else {
    assert.equal(await scope.count(), 0, 'no stale scope after switching games');
  }
  const before = await verify(page,game);
  assert.equal(before.game,game);
  assert.deepEqual(before.actual,before.expected);
  assert.ok(before.controls > 0);
  const sliders = calc.locator('input[type=range]');
  let actions = 0;
  if(game === 'genshin-impact') assert.equal(await sliders.nth(1).getAttribute('max'), '0', 'C6 cannot exceed the starting 5-star total');
  if(game === 'clash-royale') {
    assert.equal(await sliders.nth(0).getAttribute('min'), '9');
    assert.equal(await sliders.nth(0).getAttribute('max'), '15');
    assert.equal(await sliders.nth(1).getAttribute('max'), '40');
  }
  for(let i=0; i<await sliders.count(); i++) {
    const s=sliders.nth(i);
    await s.press('End');
    assert.equal(await s.inputValue(),await s.getAttribute('max'),'slider maximum');
    actions++;
  }
  const radios=calc.locator('.vc-choice-tiles');
  for(let i=0; i<await radios.count(); i++){
    const group=radios.nth(i);
    await group.locator('label').last().click();
    assert.ok(await group.locator('input').last().isChecked(),'radio choice');
    actions++;
  }
  const boxes=calc.locator('input[type=checkbox]');
  if(await boxes.count()){
    const id=await boxes.first().getAttribute('id');
    await calc.locator('label[for="'+id+'"]').click();
    assert.ok(await boxes.first().isChecked(),'checkbox');
    actions++;
  }
  const after=await verify(page,game);
  assert.deepEqual(after.actual,after.expected);
  assert.notDeepEqual(after.state,before.state);
  assert.notDeepEqual(after.actual,before.actual,'displayed price unchanged after input changes');
  if(game === 'genshin-impact') {
    // Lower the total from 20 to 3 while C6 is at 20. The browser range,
    // visible value label and computed amount must all reflect the clamp.
    await sliders.nth(0).evaluate(input => {input.value = '3'; input.dispatchEvent(new Event('input', {bubbles:true}));});
    assert.equal(await sliders.nth(1).inputValue(), '3');
    assert.equal(await sliders.nth(1).getAttribute('max'), '3');
    assert.equal(await calc.locator('.vc-field-val').nth(1).textContent(), '3');
    const limited = await verify(page,game);
    assert.deepEqual(limited.state, {fivestars:3,c6:3});
    assert.deepEqual(limited.actual, limited.expected);
    await sliders.nth(1).press('End');
    assert.equal(await sliders.nth(1).inputValue(), '3');
    await sliders.nth(0).press('End');
    assert.equal(await sliders.nth(1).getAttribute('max'), '20');
    assert.equal(await sliders.nth(1).inputValue(), '3');
    actions += 3;
  }
  await calc.locator('.g-reset').click();
  const reset=await verify(page,game);
  assert.deepEqual(reset.state,before.state,'reset state');
  assert.deepEqual(reset.actual,before.actual,'reset price');
  if(game === 'genshin-impact') assert.equal(await sliders.nth(1).getAttribute('max'), '0', 'dependent limit resets');
  return {actions:actions+1,before:before.actual,after:after.actual};
}
async function context(browser,mobile){
  const c=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  await c.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin || route.request().method()!=='GET') return route.abort();
    let p=decodeURIComponent(u.pathname).slice(1);
    if(!p || p.endsWith('/')) p+='index.html';
    if(p.startsWith('.') || p.split('/').some(x=>x.startsWith('.')) || !tracked.has(p)) return route.fulfill({status:404,body:'Missing tracked file'});
    return route.fulfill({path:path.join(root,p)});
  });
  await c.routeWebSocket('**/*', ws=>ws.close());
  return c;
}
async function runTask(browser,task){
  const c=await context(browser,task.mobile);
  const page=await c.newPage();
  page.setDefaultTimeout(5000);
  const errors=[], missing=new Set();
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.status()>=400 && r.url().startsWith(origin+'/')) missing.add(r.url());});
  try {
    const response=await page.goto(url(task.lang,task.game),{waitUntil:'domcontentloaded',timeout:20000});
    assert.equal(response.status(),200);
    assert.equal(await page.locator('html').getAttribute('lang'),task.lang);
    if(task.game){
      try{const result=await checkCalculator(page,task.game);record({...task,pass:true,...result});}
      catch(e){record({...task,pass:false,error:String(e).slice(0,600)});}
    }else{
      const select=page.locator('.vc-switcher');
      await page.waitForFunction(()=>document.querySelector('.vc-switcher')?.options.length===10);
      assert.deepEqual(await select.locator('option').evaluateAll(o=>o.map(x=>x.value)),games);
      for(const game of games){
        try{
          const tile=page.locator('.g-pick-btn[data-g="'+game+'"]');
          if(task.mobile) await tile.tap(); else await tile.click();
          assert.equal(await tile.getAttribute('aria-pressed'),'true','active game tile');
          assert.equal(await select.inputValue(),game,'picker state');
          const result=await checkCalculator(page,game);record({...task,game,pass:true,...result});
        }
        catch(e){record({...task,game,pass:false,error:String(e).slice(0,600)});}
      }
    }
    if(task.nav){
      try{
        if(task.mobile) await page.locator('.nav-burger').click();
        const button=page.locator('button[aria-controls="lang-menu"]');
        await button.click();
        assert.equal(await button.getAttribute('aria-expanded'),'true');
        const target=task.lang==='en'?'ru':'en';
        await Promise.all([page.waitForURL(url(target,task.game)),page.locator('#lang-menu a[hreflang="'+target+'"]').click()]);
        assert.equal(await page.locator('html').getAttribute('lang'),target);
        record({kindOfTest:'navigation',lang:task.lang,mobile:task.mobile,pass:true,target});
      }catch(e){record({kindOfTest:'navigation',lang:task.lang,mobile:task.mobile,pass:false,error:String(e).slice(0,600)});}
    }
  }catch(e){record({...task,pass:false,error:String(e).slice(0,600)});}
  finally{
    console.log(JSON.stringify({kind:'page-diagnostics',...task,pageErrors:errors,missing:[...missing].slice(0,30),missingCount:missing.size}));
    if(errors.length) record({...task,kindOfTest:'uncaught-js',pass:false,error:errors.slice(0,3).join('; ')});
    await c.close();
  }
}
// Verify actual clicks, native history and a visible route back to the home page.
async function checkNavigation(browser,lang,mobile){
  const c=await context(browser,mobile);
  const page=await c.newPage();
  page.setDefaultTimeout(5000);
  const home=url(lang), catalog=url(lang,'news'), hub=url(lang,'fortnite-news'), calc=url(lang,'fortnite');
  const expectURL=async expected=>{
    await page.waitForURL(expected);
    assert.equal(page.url(),expected);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
  };
  const follow=async(selector,expected)=>{
    const link=page.locator(selector).first();
    assert.equal(await link.evaluate(a=>a.href),expected);
    await Promise.all([page.waitForURL(expected),link.click()]);
    await expectURL(expected);
  };
  try{
    await page.goto(home,{waitUntil:'domcontentloaded',timeout:20000});
    await follow('.foot-nav a[href="./news.html"]',catalog);
    await follow('.news-links a[href="./fortnite-news.html"]',hub);
    await follow('.news-links a[href="./fortnite.html"]',calc);
    await page.goBack();await expectURL(hub);
    await page.goBack();await expectURL(catalog);
    await page.goForward();await expectURL(hub);
    await page.goForward();await expectURL(calc);
    await follow('nav.crumbs a[href="./"]',home);
    record({kindOfTest:'navigation-history',lang,mobile,pass:true});
  }catch(e){record({kindOfTest:'navigation-history',lang,mobile,pass:false,error:String(e).slice(0,600)});}
  finally{await c.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true});
  const tasks=[
    ...langs.map(lang=>({lang,mobile:['ar','ru','vi'].includes(lang),nav:lang==='en'||lang==='ru',kindOfTest:'homepage'})),
    ...games.map(game=>({lang:'en',game,mobile:false,kindOfTest:'standalone'})),
    ...games.map(game=>({lang:'ru',game,mobile:true,kindOfTest:'standalone'}))
  ];
  try{
    let next=0;
    await Promise.all(Array.from({length:4},async()=>{while(next<tasks.length){const task=tasks[next++];await runTask(browser,task);}}));
    for(const [lang,mobile] of [['en',false],['ru',true]]) await checkNavigation(browser,lang,mobile);
  }finally{await browser.close();}
  const failed=results.filter(x=>!x.pass);
  console.log(JSON.stringify({kind:'browser-summary',pages:tasks.length,expectedCalculatorCases:260,calculatorCases:results.filter(x=>['homepage','standalone'].includes(x.kindOfTest)).length,passed:results.filter(x=>x.pass).length,failed:failed.length,total:results.length,version:require(path.join(process.env.RUNNER_TEMP,'gav-pw','node_modules','playwright-core','package.json')).version}));
  if(failed.length || results.filter(x=>x.pass && ['homepage','standalone'].includes(x.kindOfTest)).length!==260) process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
