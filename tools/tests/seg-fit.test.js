const test = require('node:test');
const assert = require('node:assert');
const G = require('../../assets/js/seg-fit.js');

test('starts seated, fabric tight', () => {
    const st = G.newState();
    assert.strictEqual(G.totalOut(st), 0);
    assert.strictEqual(G.looseness(st, 0.5, 0.5, 200, 300), 0);
});

test('pulling peels one edge at a time, nearest to the finger first', () => {
    const st = G.newState();
    G.advance(st, 0.5, 0.95, 0.5);           // finger near the right edge
    const right = st.edges.find(e => e.n === 'right');
    assert.strictEqual(right.z, 0.5);
    assert.strictEqual(st.edges.filter(e => e.z > 0).length, 1);
    G.advance(st, 0.7, 0.5, 0.02);           // finish right, then the top (finger near top)
    assert.strictEqual(right.z, 1);
    assert.ok(Math.abs(st.edges.find(e => e.n === 'top').z - 0.2) < 1e-9);
});

test('edge comes out gradually along its length, from the end near the finger', () => {
    const st = G.newState();
    G.advance(st, 0.3, 0.95, 0.9);           // right edge, finger near its bottom end
    const right = st.edges.find(e => e.n === 'right');
    assert.ok(G.relAt(right, 0.98) > 0.9, 'bottom end of the right edge is out');
    assert.ok(G.relAt(right, 0.1) < 0.01, 'top end still in the groove');
    assert.ok(G.looseness(st, 1, 0.95, 200, 300) > G.looseness(st, 1, 0.1, 200, 300));
});

test('all the way out, then all the way back in', () => {
    const st = G.newState();
    G.advance(st, 10, null, null);
    assert.strictEqual(G.totalOut(st), 4);
    assert.ok(G.looseness(st, 0.5, 0.5, 200, 300) >= 0.85);
    G.advance(st, -1.5, 0.5, 0.5);
    assert.strictEqual(G.totalOut(st), 2.5);
    G.advance(st, -10, null, null);
    assert.strictEqual(G.totalOut(st), 0);
    assert.strictEqual(G.looseness(st, 0.3, 0.7, 200, 300), 0);
});

test('reversing mid-edge pushes the same edge back first', () => {
    const st = G.newState();
    G.advance(st, 0.6, 0.02, 0.5);           // left edge
    G.advance(st, -0.2, 0.5, 0.02);           // push back, finger now near top
    const left = st.edges.find(e => e.n === 'left');
    assert.ok(Math.abs(left.z - 0.4) < 1e-9);
    assert.strictEqual(st.edges.find(e => e.n === 'top').z, 0);
});

test('a drag from the middle peels the side the finger moves toward', () => {
  const st = G.newState();
  G.advance(st, 0.3, 0.52, 0.45, { w: 165, h: 360, mx: 6, my: 1 });   // moving right from the middle
  assert.equal(st.edges[st.active].n, 'right');
  const st2 = G.newState();
  G.advance(st2, 0.3, 0.5, 0.5, { w: 165, h: 360, mx: 0, my: -6 });   // moving up
  assert.equal(st2.edges[st2.active].n, 'top');
  const st3 = G.newState();
  G.advance(st3, 0.3, 0.48, 0.5, { w: 165, h: 360, mx: -5, my: 0 });  // moving left
  assert.equal(st3.edges[st3.active].n, 'left');
});
