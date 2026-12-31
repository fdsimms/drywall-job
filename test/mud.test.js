// Mud goes on in one smooth shape wherever the knife is moved, with no notches, jumps or square corners in it.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const draw = ({ finger, at, wait }) => async (f, n = 60) => { await finger.move(...await at(...f(0))); await finger.down(); for (let i = 1; i <= n; i++) { await finger.move(...await at(...f(i / n))); await wait(12); } await wait(300); await finger.up(); await wait(150); };
// Writes down everywhere the middle of the blade goes, then compares the mud with the shape that path should leave.
const watch = page => page.evaluate(() => { window.went2 = []; const was = pull; window.pull = null; pull = (a, b, c, d, k) => { went2.push([a, b, c, d, k.w, !!k.scrape]); was(a, b, c, d, k); }; });
const shape = page => page.evaluate(() => {
  let bare = 0, over = 0, jump = 0; const hw = Math.max(...went2.map(q => q[4])) / 2, lo = Math.min(...went2.map(q => q[4])) / 2;
  for (let i = 1; i < went2.length; i++) jump = Math.max(jump, Math.hypot(went2[i][0] - went2[i - 1][2], went2[i][1] - went2[i - 1][3]) / PF);
  for (let y = 0; y < MH; y += 3) for (let x = 0; x < FW * PF; x += 3) {
    const i = y * MW + x; if (!on[i]) continue; let d = 1e9;
    for (const [a, b, c, e] of went2) { const u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1))); d = Math.min(d, Math.hypot(x - a - u * (c - a), y - b - u * (e - b))); }
    const [a] = went2, z = went2.at(-1), end = Math.min(Math.hypot(x - a[0], y - a[1]), Math.hypot(x - z[2], y - z[3])) < hw;      // the two ends are flatter than a circle
    if (!end && d < lo * .6 && mud[i] < .3) bare++; if (d > hw * 1.05 && mud[i] > .05) over++;
  }
  return { bare, over, jump: +jump.toFixed(3), pieces: went2.length };
});
const cliff = page => page.evaluate(() => { let c = 0; for (let y = 1; y < MH - 1; y++) for (let x = 1; x < FW * PF - 1; x++) { const i = y * MW + x; if (strk[i] && Math.max(Math.abs(mud[i] - mud[i + 1]), Math.abs(mud[i] - mud[i + MW])) > .55 && base[i] > -.2) c++; } return c; });
const PATHS = { loop: [t => [2.6 + 1.1 * Math.cos(t * 6.6), 1.6 + Math.sin(t * 6.6)], 1], zigzag: [t => [2 + t * 3, 1.5 + .9 * Math.sin(t * 16)], 1], wander: [t => [1 + t * 5.5, 5.6 + 1.5 * Math.sin(t * 9)], 1] };

describe('spreading mud freely', { concurrency: 3 }, () => {
  for (const [screen, mode, self, step, tool] of [['phone', 'guide', '1', 'bed', 'knife6'], ['laptop', 'guide', '0', 'coat', 'knife10'], ['laptop', 'all', '0', 'wide', 'knife12']]) for (const [name, [f]] of Object.entries(PATHS))
    test(`${screen}, ${mode}, ${tool}: a ${name}`, () => play(screen, { mode, self, help: '0' }, async t => {
      const { page, ready, pick } = t; await ready('bed'); if (step !== 'bed') await page.evaluate(() => { S.kept = true; }); await pick(tool); await watch(page); await draw(t)(f);
      const s = await shape(page); assert.ok(s.pieces > 20, `only ${s.pieces} pieces`); assert.ok(s.jump < .03, `the knife jumped ${s.jump} feet`); assert.equal(s.over, 0, 'mud outside the stroke'); assert.ok(s.bare < 4, `${s.bare} bare spots in the stroke`);
      assert.ok(await cliff(page) < 40, `${await cliff(page)} sharp steps in the mud`);
    }));
  test('starting on a seam and leaving it, the knife stays near the finger', () => play('laptop', { mode: 'guide', help: '0' }, async t => {
    const { page, ready, pick } = t; await ready('spots2'); await pick('knife12'); await watch(page); await draw(t)(u => u < .3 ? [2 + u * 6, 4] : [3.8 + (u - .3) * 2, 4 - (u - .3) * 4.6]);
    const end = await page.evaluate(() => { const q = went2.at(-1); return [q[2] / PF, q[3] / PF, went2.some(q => q[5])]; }); assert.ok(Math.hypot(end[0] - 5.2, end[1] - .78) < .8, `it ended at ${end}`); assert.equal(end[2], false); assert.ok((await shape(page)).jump < .03);
  }));
  test('a long stroke goes over old mud without scraping it. A short one from beside it takes it off and leaves none of its own', () => play('laptop', { mode: 'all', help: '0' }, async t => {
    const { page, ready, pick } = t, mess = () => page.evaluate(() => strayArea()); await ready('bed'); await pick('knife6'); await draw(t)(u => [5, .8 + u * 1.6], 30); await watch(page);
    await draw(t)(u => [2.4 + u * 4.6, 1.5]); assert.equal(await page.evaluate(() => went2.some(q => q[5])), false, 'a long stroke turned into scraping'); const all = await mess(); assert.ok(all > 1);
    await ready('bed'); await pick('knife6'); await draw(t)(u => [5, .9 + u * 1.2], 30); const one = await mess(); await draw(t)(u => [4.3 + u * 1.7, 1.5], 40); const left = await mess(); assert.ok(left < one * .75, `${one} then ${left}`);
    assert.equal(await page.evaluate(() => { let n = 0; for (let y = 1.3 * PF | 0; y < 1.7 * PF; y++) for (let x = 4.1 * PF | 0; x < 4.6 * PF; x++) if (mud[y * MW + x] > .1) n++; return n; }), 0, 'mud left where they started');
  }));
});
