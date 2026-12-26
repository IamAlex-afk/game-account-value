// Verify the actual counter script does not rewrite static facts, including during motion.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const script = fs.readFileSync('assets/counter.js', 'utf8');
const labels = ['10', '24', '1 free', 'Web', 'PDF', '<60s'];
function run({reduce = false, hasObserver = true, hasAnimate = true} = {}) {
  let observed = [], unobserved = [], animated = [], writes = 0;
  const elements = labels.map(text => {
    const el = {};
    Object.defineProperty(el, 'textContent', {
      get: () => text,
      set: () => { writes++; throw new Error('counter cannot rewrite the real value'); }
    });
    if (hasAnimate) el.animate = () => animated.push(el);
    return el;
  });
  let callback;
  class Observer {
    constructor(fn) { callback = fn; }
    observe(el) { observed.push(el); }
    unobserve(el) { unobserved.push(el); }
  }
  const window = {matchMedia: () => ({matches: reduce})};
  if (hasObserver) window.IntersectionObserver = Observer;
  vm.runInNewContext(script, {
    window,
    document: {querySelectorAll: () => elements},
    IntersectionObserver: hasObserver ? Observer : undefined
  });
  if (reduce || !hasObserver) {
    assert.equal(observed.length, 0);
  } else {
    assert.equal(observed.length, labels.length);
    callback(elements.map(target => ({target, isIntersecting: false})));
    assert.equal(animated.length, 0);
    callback(elements.map(target => ({target, isIntersecting: true})));
    assert.equal(unobserved.length, labels.length);
    assert.equal(animated.length, hasAnimate ? labels.length : 0);
  }
  assert.equal(writes, 0);
  assert.deepEqual(elements.map(el => el.textContent), labels);
}
run();
run({reduce: true});
run({hasObserver: false});
run({hasAnimate: false});
console.log('Counter: 4/4 modes preserve every static label; no false zero.');
