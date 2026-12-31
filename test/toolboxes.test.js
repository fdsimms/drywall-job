// The tools are in a drywall toolbox and a painting toolbox, and the vacuum stands by itself.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const PAINT = ['primer', 'paint', 'brush', 'roller'];
describe('the toolboxes', { concurrency: 3 }, () => {
  for (const [screen, mode] of [['phone', 'guide'], ['phone', 'all'], ['laptop', 'all'], ['laptop', 'guide'], ['sideways', 'all'], ['small', 'guide'], ['small', 'all'], ['tablet', 'all'], ['big', 'all']]) test(`${screen}, ${mode}`, () => play(screen, { mode, texture: '1' }, async ({ page, ready, wait }) => {
    const out = () => page.evaluate(() => [...document.querySelectorAll('#bench .tool,#shelf .tool')].filter(e => e.offsetWidth).map(e => e.dataset.t)), line = () => page.textContent('#band'), tap = id => page.tap(`#bar [data-t="${id}"]`);
    const fits = async what => { const bad = await page.evaluate(() => [...document.querySelectorAll('#bar .tool')].filter(e => e.offsetWidth).map(e => { const r = e.getBoundingClientRect(), s = e.querySelector('span').getBoundingClientRect(), v = e.querySelector('svg').getBoundingClientRect(); return [e.dataset.t, r.width, r.height, s.left >= r.left - 1 && s.right <= r.right + 1 && s.bottom <= r.bottom + 1 && s.top >= r.top - 1, r.right <= innerWidth && r.bottom <= innerHeight, v.height]; }).filter(q => q[1] < 42 || q[2] < 40 || !q[3] || !q[4] || q[5] < 13)); assert.deepEqual(bad, [], what); };
    await ready('screw'); await wait(60); assert.deepEqual(await out(), []); assert.match(await line(), /Open (the|your) drywall toolbox/); await fits('shut');
    await tap('box-dry'); const dry = await out(); assert.ok(dry.includes('gun') && dry.includes('sander') && !dry.some(t => PAINT.includes(t) || t === 'vac')); assert.match(await line(), /screw gun/i); await fits('drywall');
    await tap('box-dry'); assert.deepEqual(await out(), dry, 'touching it twice shut it again');
    await tap('gun'); await wait(40); assert.equal(await page.evaluate(() => S.tool), 'gun');
    await tap('box-paint'); const wet = await out(); assert.ok(wet.includes('roller') && wet.includes('brush') && wet.every(t => PAINT.includes(t))); assert.equal(await page.evaluate(() => S.tool), 'gun', 'opening a toolbox put the tool away'); await fits('painting');
    await tap('vac'); await wait(40); assert.equal(await page.evaluate(() => S.tool), 'vac');
    await ready('prime'); await page.evaluate(() => openBox('dry')); await wait(40); assert.equal(await line(), 'Pick a tool.'); await page.evaluate(() => { S.peek = 0; sayNeed(); }); assert.match(await line(), /painting toolbox/); await tap('box-paint'); assert.match(await line(), /roller/);
    await page.evaluate(() => { S.open = 'dry'; S.miss = 9; handOver(); }); assert.ok((await out()).includes('roller'), 'a tool that was handed to them is in a toolbox that is shut');
    await page.evaluate(() => { opts.boxes = '0'; layout(); drawBench(); }); const all = await out(); for (const t of ['gun', 'roller', 'brush', 'vac', 'sander']) assert.ok(all.includes(t), t); await fits('everything out');
  }));
});
