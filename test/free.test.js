// Free hand: the knives, the tape and the brush go where the finger goes. Nothing pulls them over to a seam, a stud or an edge.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const KINDS = [['phone', 'guide', '0'], ['laptop', 'guide', '1'], ['laptop', 'all', '0'], ['sideways', 'all', '1']];
const near = (a, b, d, what) => assert.ok(Math.abs(a - b) < d, `${what}: ${a}, not ${b}`);
describe('free hand', { concurrency: 3 }, () => {
  for (const [screen, mode, self] of KINDS) test(`${screen}, ${mode}, doing all the work yourself ${self === '1' ? 'on' : 'off'}`, () => play(screen, { mode, self, free: '1', help: '0' }, async ({ page, at, ready, pick, slide, finger, tap, wait }) => {
    const mud = (x, y) => page.evaluate(([x, y]) => mud[Math.round(y * PF) * MW + Math.round(x * PF)], [x, y]), left = k => page.evaluate(k => gaps(k).reduce((n, g) => n + g[2] - g[1], 0), k), tool = () => page.evaluate(() => [T.x, T.y]);
    await ready('bed'); await pick('knife6'); const all = await left('bed');
    await slide([1, 3.3], [6, 3.3], 24); near((await tool())[1], 3.3, .05, 'the knife'); assert.ok(await mud(3.5, 3.3) > .5, 'no mud where the finger went'); assert.equal(await mud(3.5, 4), 0, 'mud on the seam, which they never touched'); assert.equal(await left('bed'), all);
    await ready('bed'); await pick('knife6'); await slide([2, 3.2], [5, 4.8], 24); assert.ok(await left('bed') < all && await left('bed') > all - 2, 'only where it crossed the seam');
    await slide([.02, 4.1], [await page.evaluate(() => FW - .02), 3.93], 40); await wait(100); assert.ok(await left('bed') < .2 || await page.evaluate(() => key()) !== 'bed', 'going along the seam by hand');

    await ready('tape'); await pick('tape'); const bare = await left('tape'), paper = (x, y) => page.evaluate(([x, y]) => base[Math.round(y * PF) * MW + Math.round(x * PF)] > .5, [x, y]);
    await slide([1, 2.6], [5, 2.6], 16); await wait(80); assert.equal(await left('tape'), bare); assert.equal(await paper(3, 2.6), false, 'tape stuck where there is no seam'); assert.match(await page.textContent('#band'), /over the seam/);
    await finger.move(...await at(1, 3.9)); await finger.down(); for (let i = 1; i <= 16; i++) { await finger.move(...await at(1 + i / 4, 3.9 + i / 80)); await wait(14); } await wait(200); assert.equal(await left('tape'), bare, "it isn't stuck down until they let go"); assert.ok(await page.evaluate(() => strip && strip.x1 > 4.8)); await finger.up(); await wait(80);
    near(bare - await left('tape'), 4, .3, 'feet of tape'); assert.ok(await paper(2, 3.95) && await paper(4.5, 4.08), 'the tape is where they put it'); assert.equal(await paper(1.2, 4.1), false);

    await ready('spots'); await pick('knife6'); const s = await page.evaluate(() => { const c = spotsLeft('spots').find(c => c.y > 1 && c.y < 3 && c.x > 1); return [c.x, c.y, spotsLeft('spots').length]; });
    await slide([s[0] - .75, s[1] - .5], [s[0] - .75, s[1] + .6], 12); near((await tool())[0], s[0] - .75, .05, 'the knife beside a stud'); assert.equal(await page.evaluate(() => spotsLeft('spots').length), s[2], 'covered a screw it never went over');
    await slide([s[0], s[1] - .5], [s[0], s[1] + .5], 12); assert.equal(await page.evaluate(() => spotsLeft('spots').length), s[2] - 1);

    await ready('edges'); await page.evaluate(() => { S.hue = 2; S.can = 'paint'; S.have.add('paint'); pickDone(); drawBench(); }); await pick('brush'); await slide([2, .7], [5, .7], 16); near((await tool())[1], .7, .05, 'the brush');
    const painted = y => page.evaluate(y => pnt[Math.round(y * PF) * MW + Math.round(3.5 * PF)], y); assert.equal(await painted(.7), 1); assert.equal(await painted(1.3), 0);
    await tap(6, 5); await wait(500); assert.equal(await page.evaluate(() => pnt[Math.round(5 * PF) * MW + 6 * PF]), 1, 'a touch paints where it is');
  }));
  for (const [screen, mode, from] of [['phone', 'guide', 'bed'], ['laptop', 'all', 'spots2']]) test(`${screen}, ${mode}: a wall can be finished from ${from}`, () => play(screen, { mode, free: '1', hint: '.3' }, async ({ page, ready, slide, pick, wait }) => {
    await ready(from); const end = Date.now() + 200e3;
    for (;;) {
      const g = await page.evaluate(() => {
        const id = st().id, need = needNow(); if (id === 'done') return { end: true }; if (S.pick) return { color: true }; if (S.full) return {}; if (need && need.length) return { tool: need[0] };
        if (id === 'spots') { const c = spotsLeft(key())[0]; return c ? { from: [c.x, Math.max(.05, c.y - .6)], to: [c.x, Math.min(7.95, c.y + .6)] } : {}; }
        if (AREA.has(id) || ['scrape', 'edges', 'vacuum'].includes(id)) { const r = id === 'sand' ? sandRun(T) : id === 'edges' ? edgeRun(T) : id === 'vacuum' ? vacRun() : id === 'scrape' ? strayRun(T) : primeRun(T); return r ? { from: [r.x0, r.y0], to: [r.x1, r.y1] } : {}; }
        const q = nextGap(); if (!q) return {}; const [s, a, b] = q; return s.h ? { from: [a, s.at], to: [b, s.at] } : { from: [s.at, a], to: [s.at, b] };
      });
      if (g.end) break; assert.ok(Date.now() < end, 'stuck during ' + await page.evaluate(() => key()));
      if (g.color) await page.tap('#colors button:nth-child(4)'); else if (g.tool) { await pick(g.tool); await wait(80); } else if (g.from) await slide(g.from, g.to); else await wait(80);
    }
  }));
});
