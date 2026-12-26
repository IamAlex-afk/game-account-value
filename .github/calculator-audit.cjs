// Execute the site's actual calculator functions, not a reimplementation.
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('assets/calculators.js', 'utf8');
const script = new vm.Script(source, {filename: 'assets/calculators.js'});
const languages = 'en ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split(' ');
const expected = 'roblox brawl-stars clash-of-clans clash-royale free-fire genshin-impact pubg-mobile mobile-legends fortnite minecraft'.split(' ');
function load(lang) {
  const context = vm.createContext({
    window: {matchMedia: () => ({matches: true})},
    document: {documentElement: {lang, getAttribute: key => key === 'lang' ? lang : null}, addEventListener() {}}
  });
  script.runInContext(context, {timeout: 5000});
  const calc = context.window.GAVCalc;
  assert.deepEqual(Array.from(calc.GAME_ORDER), expected);
  assert.deepEqual(Object.keys(calc.GAMES).sort(), expected.slice().sort());
  return calc;
}
function dimensions(cfg, sampled) {
  return [
    ...(cfg.sliders || []).map(s => {
      const n = Math.round((s.max - s.min) / s.step);
      assert.ok(Number.isFinite(n) && n >= 0 && n <= 10000);
      const values = sampled ? [...new Set([0, Math.floor(n / 2), n])] : Array.from({length: n + 1}, (_, i) => i);
      return [s.key, values.map(i => s.min + i * s.step)];
    }),
    ...(cfg.choices || []).map(c => [c.key, Array.from(c.options, x => x[0])]),
    ...(cfg.checkboxes || []).map(c => [c.key, [false, true]])
  ];
}
function* combinations(dims, i = 0, state = {}) {
  if (i === dims.length) { yield {...state}; return; }
  const [key, values] = dims[i];
  for (const value of values) {
    state[key] = value;
    yield* combinations(dims, i + 1, state);
  }
}
function calculate(cfg, state) {
  const score = cfg.score(state);
  const range = cfg.compute(state, score);
  assert.ok(Array.isArray(range) && range.length === 2, 'invalid range shape');
  assert.ok(Number.isFinite(score) && score >= 0 && score <= 1, 'invalid score');
  assert.ok(range.every(Number.isFinite), 'non-finite range');
  assert.ok(range[0] >= 0 && range[1] >= range[0], 'negative or inverted range');
  return [score, ...range];
}
const en = load('en');
const reports = [];
let failures = 0;
for (const lang of languages) {
  const calc = lang === 'en' ? en : load(lang);
  for (const id of expected) {
    const cfg = calc.GAMES[id];
    const ref = en.GAMES[id];
    assert.equal(JSON.stringify(dimensions(cfg, false)), JSON.stringify(dimensions(ref, false)), lang + ':' + id + ': control domain differs');
    if (cfg.scope) {
      const file = (lang === 'en' ? '' : lang + '/') + id + '.html';
      const html = fs.readFileSync(file, 'utf8');
      assert.ok(html.includes('id="vc-' + id + '-model-scope">' + cfg.scope + '</p>'), lang + ':' + id + ': missing or stale static scope');
    }
    assert.equal(JSON.stringify((cfg.sliders || []).map(s => s.maxFrom)), JSON.stringify((ref.sliders || []).map(s => s.maxFrom)), lang + ':' + id + ': dependent limits differ');
    let cases = 0, excluded = 0, invalid = 0, min = Infinity, max = -Infinity;
    const examples = [];
    for (const state of combinations(dimensions(cfg, lang !== 'en'))) {
      // A dependent slider cannot exceed its parent. Only reachable states
      // should count toward the arithmetic test matrix.
      if ((cfg.sliders || []).some(s => s.maxFrom && state[s.key] > state[s.maxFrom])) {
        excluded++;
        assert.throws(() => cfg.score(state), /C6 5-star count exceeds/);
        assert.throws(() => cfg.compute(state, 0), /C6 5-star count exceeds/);
        continue;
      }
      cases++;
      try {
        const result = calculate(cfg, state);
        if (lang !== 'en') assert.deepEqual(result, calculate(ref, state), 'language changes price or score');
        min = Math.min(min, result[1]);
        max = Math.max(max, result[2]);
      } catch (error) {
        invalid++;
        if (examples.length < 3) examples.push({state, error: error.message});
      }
    }
    failures += invalid;
    reports.push({lang, game: id, cases, excluded, invalid, min, max, examples});
  }
}
for (const r of reports) console.log(JSON.stringify({kind: 'calculator', ...r}));
const g = en.GAMES['genshin-impact'];
const cr = en.GAMES['clash-royale'];
for (const state of [{kt:16,maxed:63},{kt:16,maxed:40},{kt:15,maxed:41},{kt:8,maxed:0}]) {
  assert.throws(() => cr.score(state), /outside modeled bounds/);
  assert.throws(() => cr.compute(state, 1), /outside modeled bounds/);
}
assert.deepEqual(calculate(cr,{kt:15,maxed:40}), [1,150,600]);
const ml = en.GAMES['mobile-legends'];
const f = en.GAMES.fortnite;
const base = {skins: 0, ogItems: 0};
assert.throws(() => calculate(g,{fivestars:3,c6:20}), /C6 5-star count exceeds/);
assert.deepEqual(calculate(g,{fivestars:20,c6:20}), [1,8400,16000]);
assert.deepEqual(calculate(g,{fivestars:0,c6:0}), [0,5,60]);
console.log(JSON.stringify({kind: 'diagnostic', game: 'genshin-impact', impossibleStateRejected: {fivestars:3,c6:20}, comparison: calculate(g,{fivestars:3,c6:3})}));
console.log(JSON.stringify({kind:'diagnostic',game:'mobile-legends',state:{skins:800,rank:'1'},result:calculate(ml,{skins:800,rank:'1'})}));
console.log(JSON.stringify({kind:'diagnostic',game:'fortnite',state:{...base,blackknight:true,ikonik:true},result:calculate(f,{...base,blackknight:true,ikonik:true}),note:'Checks current arithmetic only; not market calibration'}));
console.log(JSON.stringify({kind:'summary',languages:languages.length,games:expected.length,fullEnglishCases:reports.filter(r=>r.lang==='en').reduce((s,r)=>s+r.cases,0),sampledOtherCases:reports.filter(r=>r.lang!=='en').reduce((s,r)=>s+r.cases,0),cases:reports.reduce((s,r)=>s+r.cases,0),excluded:reports.reduce((s,r)=>s+r.excluded,0),failures}));
process.exitCode = failures ? 1 : 0;
