// Picking up the screws, the nails, the mud or the primer shows right away: on its tile, and on the floor. What was in their hand is put down, unless the two go together.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const GOES = { screws: ['gun'], nails: ['hammer'], mud: ['knife6', 'knife10', 'knife12', 'trowel', 'curved'], primer: ['roller'] };
describe('picking up supplies', { concurrency: 3 }, () => {
  for (const [screen, mode, help] of [['phone', 'all', '0'], ['laptop', 'all', '1'], ['sideways', 'few', '1']])
    test(`${screen}, ${mode}, help ${help === '1' ? 'on' : 'off'}`, () => play(screen, { mode, help }, async ({ page, ready, pick, at, wait }) => {
      const lit = () => page.evaluate(() => [...document.querySelectorAll('#bar .held')].map(e => e.dataset.t).sort());
      const floor = () => page.evaluate(() => { const q = R.dpr, y = (R.wy + FH * R.pf + 4) * q | 0; draw(); return ctx.getImageData(R.ax * q, y, R.aw * q, R.fb * q - y).data.reduce((a, b, i) => (a * 31 + b * (i % 7)) % 1e9, 7); });
      for (const step of ['screw', 'bed', 'spots', 'prime']) for (const [got, tools] of Object.entries(GOES)) for (const before of [null, 'gun', 'knife12', 'sander', ...tools.slice(0, 1)]) {
        if (mode === 'few' && !(await page.evaluate(([step, got]) => fits(STAGES.findIndex(s => s.id === step || s.key === step), got), [step, got]))) continue;
        await ready(step); if (before) await page.evaluate(t => takeTool(t), before); await wait(30); const was = await floor(), goes = tools.includes(before), what = `${got} during ${step}, holding ${before}`;
        await pick(got); await wait(30); assert.deepEqual(await lit(), (goes ? [got, before] : [got]).sort(), what);
        if (!goes) { assert.notEqual(await floor(), was, `${what}: nothing changed on the floor`); await page.evaluate(() => { keepWall(); }); assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('drywall-job-wall')).got), got); }
        assert.match(await page.textContent('#band'), /Now g|grab|Get|Touch|Slide|Roll|Run|cover|Screw it|Nail it/i);
        const t = tools[tools.length - 1]; await page.evaluate(t => takeTool(t), t); assert.deepEqual(await lit(), [got, t].sort(), `${what}, then ${t}`);
        await page.evaluate(() => takeTool('sander')); assert.deepEqual(await lit(), ['sander']);
      }
      if (mode === 'few') return;
      await ready('screw'); await page.evaluate(() => { S.have.clear(); }); await pick('mud'); await page.touchscreen.tap(...await at(3, 3)); await page.touchscreen.tap(...await at(3, 3)); await wait(50); assert.deepEqual(await lit(), ['knife6', 'mud'], 'touching the wall twice with only the mud gets them the knife for it');
    }));
});
