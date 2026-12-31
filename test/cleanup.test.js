// Sanding leaves dust on the floor and the vacuum takes it up. The brush does the edges, where the roller can't get to.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const KINDS = [['phone', 'guide', '0'], ['phone', 'all', '1'], ['laptop', 'guide', '1'], ['laptop', 'all', '0'], ['sideways', 'guide', '0']];

describe('dust and the vacuum', { concurrency: 3 }, () => {
  for (const [screen, mode, self] of KINDS) test(`${screen}, ${mode}, doing all the work yourself ${self === '1' ? 'on' : 'off'}`, () => play(screen, { mode, self, help: '0' }, async ({ page, ready, slide, finger, pick, wait }) => {
    const left = () => page.evaluate(() => floorLeft().length), key = () => page.evaluate(() => key()), dust = () => page.evaluate(() => lying.reduce((a, b) => a + b, 0));
    await ready('sand'); assert.equal(await dust(), 0); await pick('sander');
    for (const x of [1, 3, 5, 7]) { await slide([x, 1], [x, 7], 14); await slide([x, 7], [x, 1], 14); }
    assert.ok(await dust() > 200, 'sanding left no dust on the floor');
    await ready('vacuum'); await wait(50); assert.equal(await key(), 'vacuum'); const all = await left(); assert.ok(all > 15);
    await page.evaluate(() => keepWall()); const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('drywall-job-wall'))); assert.match(kept.flr, /[3-9]{8}/, 'the dust is remembered with the wall');
    await pick('vac'); await wait(60); const f = await page.evaluate(() => ({ x: R.fl, y: floorTop(), w: R.fr - R.fl, h: R.fb - floorTop() })), go = (u, v) => finger.move(f.x + f.w * u, f.y + f.h * v);
    await go(.5, .3); await finger.down(); await finger.up(); await wait(1500); const one = await left(); assert.ok(one < all, 'a touch did nothing'); assert.ok(self === '0' || one > all * .5, 'one touch did more than what was under it');
    await go(0, .02); await finger.down(); for (let r = 0; r < 8; r++) for (let i = 0; i <= 14; i++) { await go(r % 2 ? 1 - i / 14 : i / 14, r / 7); await wait(12); } await finger.up(); await wait(200);
    assert.equal(await left(), 0, 'going over the whole floor left some behind'); await wait(2800); assert.notEqual(await key(), 'vacuum'); assert.ok(await dust() < 60);
  }));
  for (const [screen, mode] of [['phone', 'guide'], ['laptop', 'guide'], ['laptop', 'all'], ['sideways', 'guide'], ['small', 'guide']]) test(`${screen}, ${mode}: a finger that follows the hand gets all of the dust, with the vacuum itself in sight`, () => play(screen, { mode, self: '1' }, async ({ page, ready, slide, pick }) => {
    await ready('vacuum'); await pick('vac'); let n = 0;
    for (;; n++) {
      const g = await page.evaluate(() => { const r = st().id === 'vacuum' && !S.full && vacRun(); return r && { from: [r.x0, r.y0], to: [r.x1, r.y1] }; }); if (!g) break; assert.ok(n < 14, 'stuck'); await slide(g.from, g.to, 16);
      const c = await page.evaluate(() => { const h = canSize(), x = R.wx + can.x * R.pf, y = floorTop(); return { in: x - h * .4 >= R.ax && x + h * .4 <= R.ax + R.aw && y - h > R.band, reach: Math.abs(can.x - T.x) }; }); assert.ok(c.in, 'the vacuum is off the screen'); assert.ok(c.reach < 5.2, 'the hose is stretched ' + c.reach + ' ft');
    }
    assert.ok(n > 1); await page.waitForFunction(() => key() !== 'vacuum'); await pick('roller'); await page.waitForFunction(() => !can);
  }));
  test('with the vacuum turned off, there is no step for it', () => play('phone', { mode: 'all', vac: '0' }, async ({ page, ready }) => {
    assert.equal(await ready('prime'), 'prime'); assert.equal(await page.locator('#bar [data-t="vac"]').count(), 0);
    await page.evaluate(() => { fall(3, .3); fall(5, .3); pickUp('roller'); work(3, 1, 3, 6); }); await page.waitForFunction(() => !dusty);      // swept up as they start on the primer
  }));
});

describe('the brush', { concurrency: 3 }, () => {
  for (const [screen, mode, self] of KINDS) test(`${screen}, ${mode}, doing all the work yourself ${self === '1' ? 'on' : 'off'}`, () => play(screen, { mode, self, help: '0' }, async ({ page, ready, slide, finger, pick, wait }) => {
    const bare = () => page.evaluate(() => { let n = 0; for (let y = 0; y < MH; y += 2) for (let x = 0; x < FW * PF; x += 2) if (Math.min(x, FW * PF - 1 - x, y, MH - 1 - y) < 24 && pnt[y * MW + x] < .5) n++; return n; }), line = () => page.evaluate(() => S.line), W8 = mode === 'guide' ? 8 : 12;
    assert.equal(await ready('edges'), 'edges'); await wait(60); if (!(await page.evaluate(() => S.pick))) await pick('paint'); await page.tap('#colors button:nth-child(4)');
    await pick('roller'); for (let x = .1; x < W8 + .4; x += .9) await slide([x, .1], [x, 7.9], 9); const rolled = await bare(); assert.ok(rolled > 2000, 'the roller got right to the edges');
    await wait(1200); await pick('brush'); await wait(60); assert.match(await line(), /ceiling|edges/); const d = self === '1' ? .3 : .45;
    await slide([.6, d], [W8 - .6, d], 24); await wait(1100); assert.match(await line(), /corners/); await slide([d, .6], [d, 7.5], 18); await slide([W8 - d, 7.4], [W8 - d, .6], 18); await wait(1100); assert.match(await line(), /bottom/);
    await slide([W8 - .6, 8 - d], [.6, 8 - d], 24); assert.ok(await bare() < 12, `${await bare()} spots still bare along the edges`); await wait(2600); assert.ok(['paint', 'done'].includes(await page.evaluate(() => key())));
  }));
  test('a touch on what is left does that side, and nothing gets stuck', () => play('phone', { mode: 'guide' }, async ({ page, ready, tap, pick, wait }) => {
    await ready('edges'); await page.tap('#colors button:nth-child(3)'); await pick('brush');
    for (let i = 0; i < 40 && await page.evaluate(() => key()) === 'edges' && !(await page.evaluate(() => S.full)); i++) { const p = await page.evaluate(() => { const g = edgeSide(edgeGaps())[0], l = g && edgeLine(g, g.a, g.b); return l && [(l.x0 + l.x1) / 2, (l.y0 + l.y1) / 2]; }); if (p) await tap(...p); await wait(1050); }
    await wait(1500); assert.equal(await page.evaluate(() => key()), 'paint');
  }));
  for (const mode of ['guide', 'all']) test(`${mode}: after a color is picked, the brush is what they're told to get`, () => play('phone', { mode }, async ({ page, ready, pick, wait }) => {
    const line = () => page.textContent('#band'), color = async () => { if (!(await page.evaluate(() => S.pick))) await pick('paint'); await page.tap('#colors button:nth-child(4)'); await wait(50); };
    await ready('prime'); await pick('roller'); await page.evaluate(() => { prm.fill(1); touch(0, 0, MW, MH); enter(nextUp()); }); assert.equal(await page.evaluate(() => S.tool), 'roller');
    await color(); assert.equal(await page.evaluate(() => needNow()[0]), 'brush'); assert.match(await line(), /brush/);
    await ready('edges'); if (await page.evaluate(() => S.pick)) await page.evaluate(() => pickDone()); await pick('roller'); await color(); assert.match(await line(), /^Roll the paint/, 'a roller they picked themselves is theirs to use');
  }));
  test('however the painting ends, no specks are left', () => play('laptop', { mode: 'guide' }, async ({ page, ready }) => {
    await ready('paint'); assert.equal(await page.evaluate(() => { S.hue = 2; S.can = 'paint'; S.tool = 'roller'; pnt.fill(1); for (let y = 200; y < 216; y++) for (let x = 200; x < 216; x++) pnt[y * MW + x] = 0; settle(); let n = 0; for (let i = 0; i < N; i++) if (on[i] && pnt[i] < .5) n++; return key() + n; }), 'done0');
  }));
  test('with the brush turned off, the roller does the edges too', () => play('phone', { mode: 'all', brush: '0' }, async ({ page, ready, pick, slide, wait }) => {
    assert.equal(await ready('paint'), 'paint'); await pick('paint'); await page.tap('#colors button:nth-child(2)'); await wait(50); assert.equal(await page.evaluate(() => S.tool), 'roller');
    for (let x = .3; x < 12.4; x += .9) await slide([x, .1], [x, 7.9], 9); await wait(2500); assert.equal(await page.evaluate(() => key()), 'done'); assert.equal(await page.evaluate(() => pnt.some((v, i) => i % MW < FW * PF && v < .5)), false);
  }));
});
