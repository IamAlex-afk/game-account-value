// Exercise the deployed script and real markup on desktop and mobile, with and without motion.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {chromium} = require(path.join(process.env.RUNNER_TEMP, 'gav-pw', 'node_modules', 'playwright-core'));
const root = process.cwd();
const origin = 'https://gameaccountvalue.com';
const tracked = new Set(execFileSync('git', ['ls-files','-z'], {encoding:'utf8'}).split('\0'));
(async () => {
  const browser = await chromium.launch({headless: true});
  let passed = 0;
  try {
    for (const lang of ['en', 'ru', 'zh', 'ar', 'pt', 'pl']) {
      for (const mobile of [false, true]) {
        const part = lang === 'en' ? '' : lang + '/';
        const source = fs.readFileSync(path.join(root, part, 'index.html'), 'utf8');
        const htmlLabels = [...source.matchAll(/<div class="stat-num">([^<]*)<\/div>/g)].map(m => m[1]);
        assert.equal(htmlLabels.length, 5);
        const c = await browser.newContext({
          viewport: mobile ? {width:390,height:844} : {width:1440,height:900},
          isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
          reducedMotion: mobile ? 'reduce' : 'no-preference'
        });
        try {
          // Inject observation just before the real deferred counter script, after static HTML parsing.
          const watch = `window.__counterWrites = [];
            new MutationObserver(records => {
              for (const record of records) {
                const parent = record.target.nodeType === 1 ? record.target : record.target.parentElement;
                const stat = parent?.closest('.stat-num');
                if (stat) window.__counterWrites.push(stat.textContent);
              }
            }).observe(document, {childList:true, characterData:true, subtree:true});`;
          await c.route('**/*', async route => {
            const u = new URL(route.request().url());
            if (u.origin !== origin || route.request().method() !== 'GET') return route.abort();
            let p = decodeURIComponent(u.pathname).slice(1);
            if (!p || p.endsWith('/')) p += 'index.html';
            if (p.split('/').some(x => x.startsWith('.')) || !tracked.has(p)) return route.fulfill({status:404,body:'Not tracked'});
            if (p === 'assets/counter.js') {
              return route.fulfill({contentType:'application/javascript',body:watch + '\n' + fs.readFileSync(path.join(root,p),'utf8')});
            }
            return route.fulfill({path:path.join(root,p)});
          });
          const page = await c.newPage();
          const response = await page.goto(origin + '/' + part, {waitUntil:'domcontentloaded'});
          assert.equal(response.status(), 200);
          const expected = await page.evaluate(labels => labels.map(label => {
            const doc = new DOMParser().parseFromString(label, 'text/html');
            return doc.body.textContent;
          }), htmlLabels);
          const values = page.locator('.stat-num');
          assert.deepEqual(await values.allTextContents(), expected);
          for (let i = 0; i < expected.length; i++) {
            await values.nth(i).scrollIntoViewIfNeeded();
          }
          // Let the intersection observer and visual effect finish before inspecting writes.
          await page.waitForTimeout(1050);
          assert.deepEqual(await values.allTextContents(), expected);
          assert.deepEqual(await page.evaluate(() => window.__counterWrites), []);
          passed++;
          console.log(JSON.stringify({lang,mobile,pass:true,labels:expected}));
        } finally { await c.close(); }
      }
    }
  } finally { await browser.close(); }
  console.log('Counter browser: '+passed+'/12 passed');
})().catch(err => { console.error(err); process.exitCode=1; });
