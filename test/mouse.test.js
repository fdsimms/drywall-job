// With a mouse, the tool stays at the pointer with no button held, and nothing is done until they click.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const setUp = ({ page, at, wait }) => {
  const m = page.mouse, go = async (x, y, steps = 8) => m.move(...await at(x, y), { steps });
  const get = async id => { const box = await page.evaluate(id => via([id])[0], id); for (const t of box === id ? [id] : [box, id]) { const r = await page.locator(`#bar [data-t="${t}"]`).boundingBox(); await m.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 5 }); await m.down(); await m.up(); await wait(60); } };
  const drag = async (a, b, steps = 24) => { await go(...a); await m.down(); for (let i = 1; i <= steps; i++) { await m.move(...await at(a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps)); await wait(12); } await wait(260); await m.up(); };
  const held = () => page.evaluate(() => { const o = HOLD[S.tool] ? gunAt : T; return { tool: S.tool, x: o && o.x, y: o && o.y, down: rest, cursor: canvas.style.cursor }; });
  const there = async (x, y, what) => { const h = await held(); assert.equal(h.down, 0, `${what}: the tool went back down`); assert.ok(Math.hypot(h.x - x, h.y - y) < .12, `${what}: the tool is at ${h.x}, ${h.y}, not ${x}, ${y}`); return h; };
  return { m, go, get, drag, held, there };
};
const KINDS = [['laptop', 'guide', '0'], ['laptop', 'all', '0'], ['laptop', 'guide', '1'], ['big', 'all', '1']];
describe('a mouse', { concurrency: 3 }, () => {
  for (const [screen, mode, self] of KINDS) for (const tool of ['gun', 'hammer']) test(`${screen}, ${mode}, ${tool}, doing all the work yourself ${self === '1' ? 'on' : 'off'}`, () => play(screen, { mode, self, help: '0' }, async t => {
    const { page, ready, wait, finger, at } = t, { m, go, get, held, there } = setUp(t), count = () => page.evaluate(() => W.screws.length + drive.length), open = () => page.evaluate(() => openMarks().map(m => [m.x, m.y]).sort((a, b) => a[1] - b[1] || a[0] - b[0]));
    await ready('screw'); await get(tool); const marks = await open(), [a, b, c] = [marks[1], marks.at(-2), marks[Math.floor(marks.length / 2)]];
    await go(...a); await wait(1600); assert.equal(await count(), 0, 'one went in without a click'); assert.equal((await there(...a, 'waiting on a circle')).cursor, 'none');
    await go(...b, 40); await wait(300); assert.equal(await count(), 0, 'some went in on the way');
    await m.down(); await m.up(); await wait(900); assert.equal(await count(), 1, 'one click, one screw'); await there(...b, 'after a click');
    await go(...c); await m.down(); await wait(1500); await go(...a, 30); await wait(900); assert.equal(await count(), 2, 'holding the button put in more than one'); await m.up(); await wait(400); assert.equal(await count(), 2);
    await go(2, 1.4); await m.down(); await go(...a, 10); await m.up(); await wait(500); assert.equal(await count(), 3, 'pressed off a circle and let go on one'); await wait(1500); await there(...a, 'left alone');
    const p = await at(3, 5.1); await finger.move(...p); await finger.down(); await finger.up(); await wait(1800); assert.equal((await held()).down, 1, 'after a touch the tool goes back to waiting on the floor');
  }));
  for (const [screen, mode, self] of KINDS) test(`${screen}, ${mode}: the rest of the tools, doing all the work yourself ${self === '1' ? 'on' : 'off'}`, () => play(screen, { mode, self, help: '0' }, async t => {
    const { page, ready, wait } = t, { m, go, get, drag, held, there } = setUp(t), sum = () => page.evaluate(() => { let n = 0; for (let i = 0; i < N; i += 5) n += mud[i] + snd[i] + prm[i] + pnt[i]; return n + W.seams.reduce((n, s) => n + s.k.tape.reduce((a, b) => a + b, 0), 0); }), dust = () => page.evaluate(() => lying.reduce((a, b) => a + b, 0));
    for (const [step, tool] of [['bed', 'knife6'], ['tape', 'tape'], ['sand', 'sander'], ['prime', 'roller'], ['edges', 'brush'], ['paint', 'roller']]) {
      await ready(step); await page.evaluate(() => { pickDone(); if (['edges', 'paint'].includes(st().id)) { S.hue = 2; S.can = 'paint'; S.have.add('paint'); } }); await get(tool); await wait(100); const was = await sum();
      await go(3, 3.95); await wait(700); await go(5, 2, 20); await wait(500); assert.equal(await sum(), was, `${tool} worked with no button held`); await there(5, 2, tool); assert.equal((await held()).tool, tool);
      const y = tool === 'brush' ? .2 : 4; await drag([2, y], [5, y]); const now = await sum(); assert.ok(tool === 'tape' ? now !== was : now > was, `${tool} did nothing`); await wait(1500); assert.equal((await held()).tool, tool); await there(5, y, tool + ' after letting go');
      await go(5.5, 5.6); await wait(300); assert.equal(await sum(), now, `${tool} went on after they let go`); await there(5.5, 5.6, tool);
      const r = await page.locator('#bar').boundingBox(); await m.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 6 }); await wait(900); assert.equal((await held()).down, 0, `${tool} went back down when the pointer went to the tools`);
    }
    await ready('bed'); await page.evaluate(() => { held = false; S.last = 0; }); await get('knife6'); await page.evaluate(() => { S.last = -1e4; }); for (let i = 0; i < 5; i++) await go(i % 2 ? 6 : 2, 2, 10); await wait(50); assert.match(await page.textContent('#band'), /Hold the mouse button down/);
    await ready('vacuum'); await get('vac'); const all = await dust(); await go(4, 9); await wait(700); assert.equal(await dust(), all); await drag([2, 8.4], [6, 8.4]); assert.ok(await dust() < all * .95); await wait(1200); assert.equal((await held()).down, 0);
  }));
});
