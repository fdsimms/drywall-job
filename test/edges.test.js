// The radio, the light and Extras stand close to the wall. A touch at the wall's edge is always for the wall, and the buttons still work.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
describe('the edges of the wall', { concurrency: 3 }, () => {
for (const [screen, mode] of [['laptop', 'guide'], ['laptop', 'all'], ['phone', 'guide'], ['phone', 'all'], ['sideways', 'guide'], ['sideways', 'all'], ['small', 'guide'], ['tablet', 'guide'], ['big', 'all']])
  test(`${screen}, ${mode}`, () => play(screen, { mode, help: '0' }, async ({ page, ready, wait }) => {
    await ready('prime'); await page.evaluate(() => { S.can = 'primer'; takeTool('roller'); window.got = 0; addEventListener('pointerdown', () => { if (P) got++; }); });
    const look = () => page.evaluate(() => ({ got, room: $('radio').textContent + $('lamp').textContent, menu: panelOpen }));
    const spots = await page.evaluate(() => { const l = [], a = R.wx, b = a + FW * R.pf, c = R.wy, d = c + FH * R.pf; for (let i = 0; i <= 8; i++) { const x = a + (b - a) * i / 8, y = c + (d - c) * i / 8; l.push([x, c + 1], [x, d - 1], [a + 1, y], [b - 1, y], [x, c - 6], [x, d + 6]); } return l.map(([x, y]) => [Math.max(1, Math.min(R.w - 1, x)), y]); });
    for (const [x, y] of spots) { const a = await look(); await page.touchscreen.tap(x, y); await wait(25); const b = await look(); assert.deepEqual(b, { ...a, got: a.got + 1 }, `touch at ${x | 0}, ${y | 0}`); }
    for (const id of ['radio', 'lamp', 'xbtn']) { const a = await look(); await page.tap('#' + id); await wait(60); const b = await look(); assert.ok(b.room !== a.room || b.menu, `${id} did nothing`); if (b.menu) await page.evaluate(() => closePanel()); }
  }));
});

// The roller's edge is rough, like the brush's. Where two passes only just meet, that used to leave a dotted line of bare wall that the game took for painted.
describe('one pass beside another', { concurrency: 2 }, () => {
  const bare = (page, id) => page.evaluate(id => { let n = 0; for (let y = 0; y < MH; y++) for (let x = 0; x < FW * PF; x++) { const i = y * MW + x; if (on[i] && pnt[i] < .5 && (id === 'paint' || prm[i] < .5)) n++; } return n; }, id);
  for (const [screen, mode, more] of [['laptop', 'guide', {}], ['phone', 'guide', { door: '1', win: '1' }], ['laptop', 'all', { brush: '0' }]])
    test(`${screen}, ${mode}: a wall done with the game's own passes has no lines left in it`, () => play(screen, { mode, help: '0', ...more }, async ({ page, ready, pick, tap, wait }) => {
      await ready('prime');
      for (const [id, tool, can] of [['prime', 'roller', 'primer'], ['edges', 'brush', 'paint'], ['paint', 'roller', 'paint']]) {
        if (id === 'edges' && more.brush === '0') continue; assert.equal(await page.evaluate(() => { later = []; S.demo = false; return st().id; }), id);
        await page.evaluate(can => { S.have.add(can); S.can = can; if (can === 'paint') { S.hue = 4; pickDone(); } }, can); await pick(tool);
        for (let n = 0; n < 60; n++) { const p = await page.evaluate(id => { if (st().id !== id || S.full) return null; const r = id === 'edges' ? edgeRun() : primeRun(T); return r && [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]; }, id); if (!p) break; await tap(...p); await wait(80); for (let i = 0; i < 60 && await page.evaluate(() => auto.length > 0); i++) await wait(50); await wait(120); }
        for (let i = 0; i < 80 && await page.evaluate(id => st().id === id, id); i++) await wait(50); if (id !== 'edges') assert.equal(await bare(page, id), 0, id);
      }
    }));
  test('a gap between two passes of their own is shut or still to do, never a line that counts as painted', () => play('laptop', { help: '0' }, async ({ page, ready }) => {
    await ready('paint'); const wrong = await page.evaluate(() => {
      later = []; S.demo = false; S.hue = 4; S.can = 'paint'; const bad = [];
      for (const paint of [true, false]) for (const flat of [false, true]) for (let w = 0; w <= .3; w += .01) {
        pnt.fill(0); prm.fill(0); const a = 3, b = a + 2 * NAP + w; for (const at of [a, b]) for (let u = 0; u < 7.9; u += .15) flat ? primeAt(u, at, u + .15, at, paint) : primeAt(at, u, at, u + .15, paint);
        for (let q = 4; q < 12; q++) { let n = 0, seen = 0; for (let u = q * 48; u < q * 48 + 48; u++) for (let v = (a + .5) * PF; v < (b - .5) * PF; v++) { const i = flat ? v * MW + u : u * MW + v; if (paint ? pnt[i] < .5 : prm[i] < .5) { n++; break; } } for (let v = 7; v < 9; v++) if (missed(flat ? q : v, flat ? v : q, paint ? 'paint' : 'prime') > 4) seen++; if (n > 30 && !seen) bad.push([paint, flat, w.toFixed(2), q, n].join(' ')); if (w > .25 && !n) bad.push('shut a wide one ' + w); }
      } return bad;
    }); assert.deepEqual(wrong, []);
  }));
});
