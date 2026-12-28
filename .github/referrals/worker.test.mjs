import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {resolve} from './worker.mjs';

const env = {RESOLVER_ORIGIN: 'https://resolver.invalid', BOT_USERNAME: 'ExampleBot'};
const base = 'https://gameaccountvalue.com';
const target = 'https://t.me/eXampleBot?start=_tgr_A-b_C';
const redirect = url => new Response(null, {status:302, headers:{Location:url, 'Set-Cookie':'fixture=1'}});
test('fresh HEAD lookup only; exact Telegram redirect or subsequent revocation', async () => {
  let calls = 0;
  for (const method of ['GET','HEAD']) {
    const response = await resolve(new Request(base+'/r/Gamer?source=private', {
      method, headers:{Cookie:'fixture=1', Authorization:'fixture'},
    }), env, (url, options) => {
      assert.equal(url, env.RESOLVER_ORIGIN+'/r/Gamer');
      assert.equal(options.method,'HEAD');
      assert.equal(options.redirect,'manual');
      assert.equal(options.cache,'no-store');
      assert.equal(options.headers, undefined);
      return ++calls === 1 ? redirect(target) : new Response(null,{status:410});
    });
    assert.equal(response.status, calls === 1 ? 302 : 404);
    assert.equal(response.headers.get('Location'), calls === 1 ? target : null);
    assert.equal(response.headers.get('Set-Cookie'),null);
    assert.match(response.headers.get('Cache-Control'),/no-store/);
    assert.match(response.headers.get('X-Robots-Tag'),/noindex/);
    assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
  }
  assert.equal(calls,2);
});
test('reject invalid public inputs before contacting resolver', async () => {
  let calls=0;
  for (const [url,method,status] of [[base+'/r/a','GET',404],[base+'/r/a/b','GET',404],
    [base+'/ru/','GET',404],[base+'/r/abc','POST',405],['https://example.org/r/abc','GET',404]]) {
    assert.equal((await resolve(new Request(url,{method}),env,()=>{calls++;})).status,status);
  }
  assert.equal(calls,0);
});
test('only supported affiliate URLs from successful lookups can leave the edge', async () => {
  const req=new Request(base+'/r/alice');
  for(const url of ['https://t.me/OtherBot?ref=a','https://t.me/examplebot?start=ordinary',
    'https://t.me/examplebot?ref=a&x=b','https://elsewhere.test','https://t.me/examplebot?ref=a#part']) {
    assert.equal((await resolve(req,env,()=>redirect(url))).status,503);
  }
  for(const status of [200,301,429,500]) assert.equal((await resolve(req,env,()=>new Response(null,{status}))).status,503);
  assert.equal((await resolve(req,env,()=>Promise.reject(new Error()))).status,503);
  assert.equal((await resolve(req,env,()=>redirect('https://t.me/ExampleBot?ref=A'))).status,302);
});
test('PWA passes /r/ directly to the browser', () => {
  let handler;
  vm.runInNewContext(readFileSync(new URL('../../sw.js',import.meta.url),'utf8'),{
    URL,self:{location:{origin:base},addEventListener:(name,fn)=>{if(name==='fetch')handler=fn;}},
  });
  handler({request:{url:base+'/r/Gamer',method:'GET',mode:'navigate'},
    respondWith:()=>assert.fail('referral entered offline cache')});
});
