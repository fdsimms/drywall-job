// "Do all the work yourself": nothing happens except right where a tool is touched, and the wall can still be finished.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const ON = { self: '1', texture: '1' };

describe('doing all the work yourself', { concurrency: 3 }, () => {
for (const screen of ['phone', 'laptop']) {
  test(`${screen}: the screw gun only works where it's put`, () => play(screen, ON, async ({ page, ready, tap, slide, pick, wait }) => {
    const screws = () => page.evaluate(() => W.screws.length), start = async (shown = true) => { await ready('screw'); if (!shown) await page.evaluate(() => S.shown.clear()); await pick('gun'); };
    await start(false); await wait(4000); assert.equal(await screws(), 0, 'nobody touched it');
    await start(); await page.evaluate(() => { S.last = now - 24e3; }); await wait(3000); assert.equal(await screws(), 0, 'left alone for longer');
    await start(); await tap(3, 1.2); await wait(600); assert.equal(await screws(), 0, 'touched the wall away from any circle');
    await start(); await slide([4, .3], [4, 3.7], 14); await wait(600); assert.equal(await screws(), 0, 'slid past circles without stopping');
    await start(); await tap(...await page.evaluate(() => [W.marks[4].x, W.marks[4].y])); await wait(600); assert.equal(await screws(), 1, 'touched a circle');
  }));
  test(`${screen}: one touch only changes what's under the tool`, () => play(screen, ON, async ({ page, ready, tap, pick, wait }) => {
    for (const [step, tool, x, y] of [['bed', 'knife6', 3, 1.5], ['tape', 'tape', 3, 1], ['coat', 'knife6', 5, 4], ['spots', 'knife6', 3, 1.5], ['wide', 'knife12', 3, 4], ['sand', 'sander', 3, 4], ['texture', 'sprayer', 3, 2], ['prime', 'roller', 3, 2], ['edges', 'brush', 3, .3], ['paint', 'roller', 3, 2]]) {
      await ready(step); await page.evaluate(() => { S.hue = 3; }); await pick(tool); await wait(80);
      await page.evaluate(() => { newStroke(); window.before = [mud, snd, prm, pnt, spr].map(a => a.slice()); window.tapeBefore = W.seams.map(s => s.k.tape.join()).join(); });
      await tap(x, y); await wait(1200);
      const far = await page.evaluate(([x, y]) => { let far = 0; [mud, snd, prm, pnt, spr].forEach((a, n) => { for (let j = 0; j < MH; j += 3) for (let i = 0; i < FW * PF; i += 3) { const q = j * MW + i; if (Math.abs(a[q] - before[n][q]) > .05) far = Math.max(far, Math.hypot(i / PF - x, j / PF - y)); } }); return far; }, [x, y]);
      assert.ok(far < 1.4, `${tool} during ${step} worked ${far.toFixed(1)} feet away`);
      if (step === 'tape') assert.equal(await page.evaluate(() => W.seams.map(s => s.k.tape.join()).join() === tapeBefore), true, 'tape went on away from the seam');
    }
  }));
}

for (const [screen, mode, from] of [['phone', 'guide', 'screw'], ['laptop', 'guide', 'wide'], ['sideways', 'guide', 'sand'], ['laptop', 'all', 'sand']])
  test(`${screen}, ${mode}: the wall can be finished from ${from}`, () => play(screen, { ...ON, mode, hint: '.3' }, async ({ page, ready, tap, slide, pick, wait }) => {
    await ready(from); const end = Date.now() + 100e3;
    for (;;) {
      const g = await page.evaluate(() => {
        const id = st().id, need = needNow(); if (id === 'done') return { end: true }; if (S.pick) return { color: true }; if (S.full) return {}; if (need && need.length) return { tool: need[0] };
        if (id === 'screw') { const m = openMarks()[0]; return m ? { tap: [m.x, m.y] } : {}; }
        if (id === 'spots') { const c = spotsLeft(key())[0]; return c ? { from: [c.x, Math.max(.05, c.y - .6)], to: [c.x, Math.min(7.95, c.y + .6)] } : {}; }
        if (AREA.has(id) || ['scrape', 'edges', 'vacuum'].includes(id)) { const r = id === 'sand' ? sandRun(T) : id === 'edges' ? edgeRun(T) : id === 'vacuum' ? vacRun() : id === 'scrape' ? strayRun(T) : primeRun(T); return r ? { from: [r.x0, r.y0], to: [r.x1, r.y1] } : {}; }
        const q = nextGap(); if (!q) return {}; const [s, a, b] = q; return s.h ? { from: [a, s.at], to: [b, s.at] } : { from: [s.at, a], to: [s.at, b] };
      });
      if (g.end) break; assert.ok(Date.now() < end, 'stuck during ' + await page.evaluate(() => key()));
      if (g.color) await page.tap('#colors button:nth-child(4)'); else if (g.tool) { await pick(g.tool); await wait(80); } else if (g.tap) { await tap(...g.tap); await wait(40); } else if (g.from) await slide(g.from, g.to); else await wait(80);
    }
    assert.equal(await page.evaluate(() => { let bare = 0; for (let i = 0; i < N; i++) if (on[i] && pnt[i] < .5) bare++; return bare; }), 0, 'bare wall left');
  }));
});
