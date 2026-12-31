// Every tool can be picked up at every step, does its own job on the wall, and stays in the hand.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const STEPS = ['screw', 'bed', 'tape', 'coat', 'spots', 'wide', 'spots2', 'final', 'sand', 'vacuum', 'texture', 'prime', 'edges', 'paint', 'done'];
const TOOLS = ['gun', 'hammer', 'tape', 'knife6', 'knife10', 'knife12', 'trowel', 'curved', 'sander', 'vac', 'sprayer', 'brush', 'roller', 'paint'];
const look = page => page.evaluate(() => {
  const o = { mud: 0, sanded: 0, primed: 0, painted: 0, color: 0, sprayed: 0, bumps: 0 };
  for (let i = 0; i < N; i += 7) { o.mud += Math.abs(mud[i]) * (i % 13 + 1); o.sanded += snd[i]; o.primed += prm[i]; o.painted += pnt[i]; o.color += hue[i] * pnt[i]; o.sprayed += spr[i]; o.bumps += tex[i]; }
  return { ...o, screws: W.screws.filter(c => !c.nail).length, nails: W.screws.filter(c => c.nail).length, tape: W.seams.reduce((n, s) => n + s.k.tape.reduce((a, b) => a + b, 0), 0), flattens: canFlatten(), dust: lying.reduce((a, b) => a + b, 0), tool: S.tool };
});
const did = (t, a, b, step) => t === 'gun' ? b.screws > a.screws : t === 'hammer' ? b.nails > a.nails : t === 'tape' ? (a.tape ? b.tape === a.tape : b.tape > 20)
  : t === 'sander' ? b.sanded > a.sanded || a.sanded > 4e4 : t === 'sprayer' ? b.sprayed > a.sprayed || a.sprayed > 1e5 : t === 'vac' ? b.dust < a.dust * .97 : t === 'roller' || t === 'brush' ? b.primed > a.primed || b.painted > a.painted || step === 'done'
  : t === 'paint' ? b.painted > a.painted || b.color > a.color : a.flattens ? b.bumps < a.bumps : Math.abs(b.mud - a.mud) > 5;

describe('every tool at every step', { concurrency: 3 }, () => {
for (const [screen, mode] of [['phone', 'guide'], ['laptop', 'all']]) for (let part = 0; part < 4; part++) {
  const steps = STEPS.filter((_, i) => i % 4 === part);
  test(`${screen}, ${mode}: every tool during ${steps.join(', ')}`, () => play(screen, { mode, texture: '1' }, async ({ page, ready, pick, tap, slide, wait }) => {
    for (const step of steps) for (const t of TOOLS) {
      const on = await ready(step); assert.ok(on === step || step === 'sand' && on === 'scrape', `wanted a wall ready for ${step}, got ${on}`);
      await wait(60); if (step === 'done') await page.evaluate(() => { S.doneAt = now - 9e3; drawBench(); });
      await pick(t); await wait(60);
      if (await page.evaluate(() => S.pick)) { assert.ok(t === 'paint' || t === 'roller' || t === 'brush', `${t} opened the colors during ${step}`); await page.tap('#colors button:nth-child(5)'); await wait(80); }
      if (t === 'vac') await page.evaluate(() => { for (let x = 1; x < 7; x += .3) fall(x, .3); if (st().id === 'done') enter(nextUp(), true); });
      const held = t !== 'paint' ? t : step === 'paint' || step === 'done' ? 'roller' : 'brush', floor = t === 'vac' && await page.evaluate(() => FH + (R.fb - floorTop()) * .3 / R.pf), a = await look(page); assert.equal(a.tool, held, `picked up ${t} during ${step}`);
      if (t === 'gun' || t === 'hammer') { await tap(3.1, 4.85); await wait(300); for (let i = 0; i < 60 && await page.evaluate(() => drive.length > 0); i++) await wait(50); await wait(50); } else if (floor) { await slide([2, floor], [6, floor], 8); await wait(200); } else { await slide(...(t === 'tape' || t.startsWith('knife') || t === 'trowel' || t === 'curved' ? [[1, 4.05], [5, 3.95]] : [[2, 3.8], [5, 4.3]]), 8); await wait(200); }
      const b = await look(page); assert.ok(did(t, a, b, step), `${t} did nothing during ${step}`); assert.equal(b.tool, held, `${t} was taken away during ${step}`);
    }
  }));
}
});
