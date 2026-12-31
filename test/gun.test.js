// The screw gun and the hammer only work where they're put: on a circle that's touched, or where they stop. Never on the ones they pass, and never far away.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
describe('the screw gun and the hammer', { concurrency: 3 }, () => {
  for (const [screen, mode, self, tool] of [['laptop', 'guide', '0', 'gun'], ['laptop', 'all', '0', 'gun'], ['phone', 'guide', '0', 'gun'], ['phone', 'all', '0', 'hammer'], ['sideways', 'guide', '0', 'gun'], ['laptop', 'guide', '1', 'hammer'], ['laptop', 'all', '1', 'gun'], ['phone', 'guide', '1', 'gun']])
    test(`${screen}, ${mode}, ${tool}, doing all the work yourself ${self === '1' ? 'on' : 'off'}`, () => play(screen, { mode, self }, async ({ page, at, ready, pick, tap, slide, wait }) => {
      const count = () => page.evaluate(() => W.screws.length + drive.filter(d => !d.blank).length), start = async () => { await ready('screw'); await pick(tool); await wait(450); };
      const drag = async (a, b, stop) => { await page.mouse.move(...a); await page.mouse.down(); for (let i = 1; i <= 16; i++) { await page.mouse.move(a[0] + (b[0] - a[0]) * i / 16, a[1] + (b[1] - a[1]) * i / 16); await wait(16); } const during = await count(); if (stop) await wait(stop); await page.mouse.up(); await wait(60); return during; };
      const mark = f => page.evaluate(f => { const m = W.marks.filter(m => !m.done).sort((a, b) => f === 'low' ? b.y - a.y || Math.abs(a.x - 4) - Math.abs(b.x - 4) : a.y - b.y || Math.abs(a.x - 4) - Math.abs(b.x - 4))[0]; return [m.x, m.y]; }, f);

      await start(); await slide([.5, 6.9], [7.5, .9], 16); await wait(300); assert.ok(await count() <= 1, 'a quick slide across the wall put in more than the one it ended on');

      await start(); await tap(...await mark('low')); await wait(700); assert.equal(await count(), 1, 'touching a circle');
      const spot = await page.evaluate(() => { for (let y = 10; y < R.h; y += 6) for (let x = 10; x < R.w; x += 6) if (onTool(x, y) && onTool(x + 14, y + 14) && onTool(x - 8, y - 8)) return [x, y]; }); assert.ok(spot, "couldn't find the tool on the screen");
      assert.equal(await drag(spot, [spot[0] + 30, spot[1] - (await at(0, 6))[1] + (await at(0, 1))[1]]), 1, 'dragging the tool off to another circle put some in on the way'); assert.ok(await count() <= 2, 'letting go put in more than one');

      await start(); const [x, y] = await mark('high'), floor = await at(4, 8.5), hold = await page.evaluate(([x, y]) => { P = { mouse: true }; let best = null, d = 9; for (let j = -1; j < 9; j += .05) for (let i = -1; i < FW + 1; i += .05) { const o = tip({ x: i, y: j }), q = Math.hypot(o.x - x, o.y - y); if (q < d) { d = q; best = [i, j]; } } P = null; return best; }, [x, y]);
      assert.equal(await drag(floor, await at(...hold), 900), 0, 'carrying it up from the floor put some in on the way'); assert.deepEqual(await page.evaluate(() => W.screws.map(c => [c.x, c.y])), [[x, y]], 'stopping on a circle');

      await start(); const last = await page.evaluate(() => { const l = [...W.marks].sort((a, b) => a.x + a.y - b.x - b.y); for (const m of l.slice(1)) setScrew(m.x, m.y); enter(nextUp()); return [key(), W.screws.length]; }); assert.equal(last[0], 'screw');
      await page.evaluate(t => { S.tool === t || takeTool(t); }, tool); await tap(5, 6.8); await wait(700); assert.equal(await page.evaluate(() => W.marks.filter(m => !m.done).length), 1, 'the last one went in from a touch far away');
    }));
});
