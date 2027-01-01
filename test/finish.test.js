// Finishing the trim: the nails, the holes, the caulk and the paint. And the hawk and the mud pan.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const ON = { door: '1', win: '1', board: '1', nailer: '1', fill: '1', trim: '1', hawk: '1', help: '0' };
const look = page => page.evaluate(() => ({ id: st().id, nails: W.nails.map(m => m.flat ? 4 : m.full ? 3 : m.sunk ? 2 : m.done ? 1 : 0).join(''), caulk: W.beads.reduce((n, b) => n + b.k.reduce((a, v) => a + v, 0), 0), left: W.parts.map(p => face(p).left), tool: S.tool, line: S.line, screws: W.screws.length }));
const still = async (page, wait) => { await wait(60); for (let i = 0; i < 80 && await page.evaluate(() => auto.length > 0 || drive.length > 0); i++) await wait(50); await wait(60); };
const where = (page, what) => page.evaluate(what => { const m = { nail: trimLeft, set: proud, putty: nailHoles, rub: lumps }[what]()[2]; return [m.x, m.y]; }, what);
const color = async (page, n) => { if (await page.evaluate(() => S.pick)) await page.tap(`#colors button:nth-child(${n})`); };

describe('finishing the trim', { concurrency: 3 }, () => {
  for (const [screen, mode] of [['phone', 'guide'], ['laptop', 'guide'], ['laptop', 'all'], ['sideways', 'all'], ['small', 'guide'], ['tablet', 'all']]) test(`${screen}, ${mode}: what's in each toolbox`, () => play(screen, { mode, ...ON, texture: '1' }, async ({ page, ready, wait }) => {
    await ready('nail'); const open = async k => { await page.tap(`#bar [data-t="box-${k}"]`); await wait(40); return page.evaluate(() => [...document.querySelectorAll('#bench .tool')].map(e => e.dataset.t)); };
    const fits = () => page.evaluate(() => [...document.querySelectorAll('#bar .tool')].filter(e => e.offsetWidth).filter(e => { const r = e.getBoundingClientRect(), s = e.querySelector('span').getBoundingClientRect(); return s.width > r.width + 1 || s.bottom > r.bottom + 2 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.width < 40 || r.height < 30; }).map(e => e.dataset.t));
    assert.deepEqual(await open('trim'), ['nailer', 'brads', 'hammer', 'finish']); assert.deepEqual(await fits(), []);
    const dry = await open('dry'); for (const t of ['gun', 'hammer', 'pan', 'hawk', 'mud']) assert.ok(dry.includes(t), t); assert.deepEqual(await fits(), []);
    const wet = await open('paint'); for (const t of ['nailset', 'putty', 'paper', 'caulk', 'brush2', 'brush', 'roller']) assert.ok(wet.includes(t) && !dry.includes(t), t); assert.deepEqual(await fits(), []);
    await page.evaluate(() => { opts.boxes = '0'; layout(); drawBench(); }); const all = await page.evaluate(() => [...document.querySelectorAll('#bar .tool')].filter(e => e.offsetWidth).map(e => e.dataset.t)); assert.equal(new Set(all).size, all.length, 'one of each'); for (const t of [...dry, ...wet, 'nailer', 'brads', 'finish']) assert.ok(all.includes(t), t);
    await page.evaluate(() => { Object.assign(opts, { door: '0', win: '0', board: '0', boxes: '1' }); begin(0); }); assert.equal(await page.evaluate(() => document.querySelectorAll('#boxes .tool').length), 3, 'no finish carpentry without any trim');
  }));
  for (const [screen, mode, more] of [['phone', 'guide', {}], ['laptop', 'guide', {}], ['laptop', 'all', {}], ['phone', 'all', { self: '1' }], ['laptop', 'guide', { self: '1' }], ['laptop', 'all', { free: '1' }]]) test(`${screen}, ${mode} ${Object.keys(more)}: one touch does one thing, right where it is`, () => play(screen, { mode, ...ON, ...more }, async ({ page, ready, pick, tap, wait }) => {
    const went = async (step, tools, to) => {
      assert.equal(await ready(step), step); for (const t of tools) await pick(t); const was = await look(page); assert.equal(was.tool, tools[0]); const p = await where(page, step); await tap(...p); await still(page, wait);
      let now = await look(page); assert.deepEqual([...now.nails].filter((c, i) => c !== was.nails[i]), [String(to)], step + ' changed something else, or nothing'); assert.equal(now.screws, was.screws);
      await tap(...await page.evaluate(() => { let b = [0, 0], d = 0; for (let x = 1; x < FW - 1; x += .5) for (let y = 1; y < 7; y += .5) { const q = Math.min(...W.nails.map(m => Math.hypot(m.x - x, m.y - y))); if (q > d) { d = q; b = [x, y]; } } return b; })); await still(page, wait); const after = await look(page); assert.equal(after.nails, now.nails, `${step}: a touch on the wall, a long way from any of them`); assert.equal(after.screws, was.screws);
    };
    await went('nail', ['nailer', 'brads'], 2); await went('nail', ['hammer', 'finish'], 1); await went('set', ['nailset'], 2); await went('putty', ['putty'], 3); await went('rub', ['paper'], 4);
    assert.equal(await ready('caulk'), 'caulk'); await pick('caulk'); await tap(...await page.evaluate(() => { const b = W.beads.find(b => !b.h); return [b.at, b.a + 2]; })); await still(page, wait); let s = await look(page); assert.ok(s.caulk > 3 && s.caulk < 40, 'some of the caulk: ' + s.caulk);
    assert.equal(await ready('trim'), 'trim'); if (mode !== 'guide') await pick('paint'); await color(page, 1); if ((await look(page)).tool !== 'brush2') await pick('brush2'); const was = (await look(page)).left; await tap(...await page.evaluate(() => { const p = W.parts.find(p => p.side === 'left'); return [p.x + .16, p.y + 2]; })); await still(page, wait);
    s = await look(page); assert.ok(s.left.some((n, i) => n < was[i]) && s.left.some(n => n > 0), 'some of the paint'); assert.equal(await page.evaluate(() => W.parts.filter(isDoor).reduce((n, p) => n + p.g.reduce((a, v) => a + (v > 0), 0), 0)), 0, 'none of it on the door');
  }));
  for (const [screen, mode, more] of [['laptop', 'guide', {}], ['phone', 'guide', {}], ['phone', 'all', { self: '1' }], ['laptop', 'all', { free: '1', nailer: '0' }]]) test(`${screen}, ${mode} ${Object.keys(more)}: from the nails to the last of the paint, and nothing that shows is left bare`, () => play(screen, { mode, ...ON, ...more }, async ({ page, ready, pick, tap, slide, wait }) => {
    await ready('nail'); const end = Date.now() + 100e3, ids = [];
    for (;;) {
      const g = await page.evaluate(() => {
        const id = st().id, need = needNow(); if (id === 'done') return { id, end: true }; if (S.pick) return { id, color: id === 'pdoor' ? 4 : 1 }; if (S.full || S.demo || auto.length || drive.length) return { id }; if (need && need.length) return { id, tool: need[0] };
        const m = { nail: trimLeft, set: proud, putty: nailHoles, rub: lumps }[id]; if (m) return { id, tap: [m()[0].x, m()[0].y] }; const q = nextGap(); if (!q) return { id }; const [s, a, b] = q, o = (Math.random() - .5) * .06; return s.h ? { id, from: [a, s.at + o], to: [b, s.at - o] } : { id, from: [s.at + o, a], to: [s.at - o, b] };
      });
      if (ids[ids.length - 1] !== g.id) ids.push(g.id); if (g.end) break; assert.ok(Date.now() < end, 'stuck: ' + ids.join(' ') + ' ' + JSON.stringify(await look(page)));
      if (g.color) await color(page, g.color); else if (g.tool) { await pick(g.tool); await wait(40); } else if (g.tap) { await tap(...g.tap); await wait(40); } else if (g.from) await slide(g.from, g.to, 9); else await wait(50);
    }
    assert.deepEqual(ids, ['nail', ...more.nailer === '0' ? ['set'] : [], 'putty', 'rub', 'caulk', 'trim', 'pdoor', 'done']); const s = await look(page); assert.match(s.nails, /^4+$/); assert.ok(s.left.every(n => !n));
    const bare = await page.evaluate(() => W.parts.map(p => {                // what's on the screen, next to the same piece painted all over
      const a = partPic(p).c, b = partPic(p, isDoor(p) ? S.dhue : S.tint).c, c = cv(a.width, a.height), x = c.getContext('2d'), k = R.pf * R.dpr; x.drawImage(a, 0, 0); x.drawImage(coatPic(p).c, 0, 0); const q = x.getImageData(0, 0, c.width, c.height).data, r = b.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
      for (let v = 0; v < c.height; v++) for (let u = 0; u < c.width; u++) { const i = (v * c.width + u) * 4, X = (u - 1.5) / k, Y = (v - 1.5) / k; if (r[i + 3] > 250 && X > .03 && Y > .03 && X < p.w - .03 && Y < p.h - .03 && shows(p, X, Y) && Math.abs(q[i] - r[i]) + Math.abs(q[i + 1] - r[i + 1]) + Math.abs(q[i + 2] - r[i + 2]) > 90) n++; } return n; }));
    assert.ok(bare.every(n => n < 12), 'bare: ' + bare);
  }));
  test('the colors: white is only for the trim, and the door has a color of its own', () => play('laptop', { mode: 'guide', ...ON }, async ({ page, ready, slide, wait }) => {
    const names = () => page.evaluate(() => [...document.querySelectorAll('#colors button')].map(b => b.textContent)); await ready('edges'); assert.ok((await names()).length === 6 && !(await names()).includes('White'));
    await ready('trim'); assert.equal((await names())[0], 'White'); assert.match((await look(page)).line, /color for the trim/); await color(page, 5); await wait(60); assert.deepEqual(await page.evaluate(() => [PAINTS[S.tint][0], S.hue]), ['Red', 3]);
    const door = await page.evaluate(() => { const p = W.parts.find(isDoor); return [p.x + p.w / 2, p.y]; }); await page.evaluate(() => takeTool('brush2')); await slide([door[0], door[1] + 1], [door[0], door[1] + 5]); await wait(200); assert.equal(await page.evaluate(() => (face(W.parts.find(isDoor)), W.parts.find(isDoor).g.some(v => v))), false, 'the trim’s paint got on the door');
    await ready('pdoor'); assert.match((await look(page)).line, /color for the door/); await color(page, 3); await wait(60); assert.deepEqual(await page.evaluate(() => [PAINTS[S.dhue][0], PAINTS[S.tint][0]]), ['Green', 'White']);
    await page.evaluate(() => takeTool('brush2')); await slide([door[0], door[1] + 1], [door[0], door[1] + 5]); await wait(200); assert.ok(await page.evaluate(() => W.parts.find(isDoor).g.some(v => v === 3))); assert.ok(await page.evaluate(() => W.parts.filter(p => !isDoor(p)).every(p => p.g.every(v => v !== 3))), 'the door’s paint got on the trim');
  }));
  test('putty or sandpaper over paint is something to touch up', () => play('laptop', { mode: 'all', ...ON }, async ({ page, ready }) => {
    await ready('done'); const r = await page.evaluate(() => { const m = W.nails[0], was = nextUp(); m.full = m.flat = false; const a = st().id, b = STAGES[nextUp()].id; S.tool = 'putty'; workTrim('putty', m.x - .1, m.y, m.x + .1, m.y, null, m); const c = STAGES[nextUp()].id; S.tool = 'paper'; workTrim('rub', m.x - .4, m.y, m.x + .4, m.y, null, m); return [STAGES[was].id, b, c, STAGES[nextUp()].id, m.p.left > 0 && m.p.left < 40]; });
    assert.deepEqual(r, ['done', 'putty', 'rub', 'trim', true]);
  }));
  test('a wall that is left and gone back to keeps the nails, the putty, the caulk and the paint', () => play('laptop', { mode: 'all', ...ON, self: '1' }, async ({ page, ready }) => {
    for (const step of ['nail', 'set', 'putty', 'rub', 'caulk', 'trim', 'pdoor']) {
      await ready(step); const r = await page.evaluate(() => {
        const on = () => JSON.stringify([st().id, W.nails.map(m => [m.done, m.sunk, m.full, m.flat].map(Boolean)), W.beads.map(b => [...b.k]), S.tint, S.dhue, S.hold, W.parts.map(coatFeet)]);
        W.nails[1].done = true; if (st().id === 'putty') W.nails[1].full = true; W.beads[1].k.fill(1, 0, 6); S.hold = 'hawk'; S.load = .4; if (S.tint != null || st().id === 'trim') { S.tint = S.tint ?? 2; const p = W.parts.find(p => p.side === 'top'); S.dip = S.tint; brushOn(p, p.x, p.y + .16, p.x + 1.5, p.y + .16, .3, S.tint); } enter(nextUp()); S.demo = false; lastKept = ''; keepWall(); const was = on(), d = findWall(); putBack(d); return [was, on(), S.load]; });
      assert.equal(r[1], r[0], step); assert.equal(r[2], .4);
    }
    const old = await page.evaluate(() => { const d = findWall(); for (const k of ['bd', 'tp', 'tint', 'dhue', 'hold', 'load']) delete d[k]; d.put = d.put.map(q => '1' + q.slice(1).replace(/./g, '1')); putBack(d); return [S.hold, S.load, S.tint, proud().length === W.nails.length]; }); assert.deepEqual(old, [null, 1, null, true], 'one kept from before there was any of this');
  }));
  test('turning them on and off, and Try it now', () => play('phone', { mode: 'guide', ...ON }, async ({ page, ready, wait }) => {
    const set = (k, v) => page.evaluate(([k, v]) => { openPanel('extras'); document.querySelector(`#extras [data-set="${k}"] [data-v="${v}"]`).click(); closePanel(); later = []; S.demo = false; return st().id; }, [k, v]);
    await ready('putty'); assert.equal(await set('fill', '0'), 'trim'); assert.equal(await set('trim', '0'), 'done'); assert.equal(await set('fill', '1'), 'putty'); await set('trim', '1');
    for (const [k, id] of [['nailer', 'nail'], ['fill', 'set'], ['trim', 'trim'], ['hawk', 'bed']]) for (const any of ['1', '0']) { await page.evaluate(([k, any]) => { opts.door = opts.win = opts.board = any; opts[k] = '0'; openPanel('extras'); document.querySelector(`[data-try="${k}"]`).click(); }, [k, any]); await wait(120); assert.deepEqual(await page.evaluate(k => [st().id, opts[k]], k), [id, '1'], `Try it now, ${k} ${any}`); }
    await page.evaluate(() => { opts.door = opts.win = opts.board = '1'; }); await ready('nail'); await page.evaluate(() => { opts.nailer = '0'; drawBench(); }); assert.deepEqual(await page.evaluate(() => wanting(S.st)), ['hammer']);
  }));
});

describe('the hawk and the mud pan', { concurrency: 3 }, () => {
  for (const [screen, mode, hold] of [['phone', 'guide', 'pan'], ['laptop', 'all', 'hawk']]) test(`${screen}, ${mode}: the ${hold} empties as the mud goes on, and is filled again`, () => play(screen, { mode, ...ON, door: '0', win: '0', board: '0' }, async ({ page, ready, pick, slide, wait }) => {
    await ready('bed'); assert.ok((await page.evaluate(() => needNow())).includes(hold)); await pick(hold); if (mode !== 'guide') await pick('mud'); await pick('knife6'); await wait(60); assert.equal(await page.evaluate(() => needNow()), null);
    await slide([.05, 4], [7.95, 4], 20); await wait(120); const load = await page.evaluate(() => S.load); assert.ok(load < .8 && load > .2, 'load ' + load);
    await page.evaluate(() => { S.load = .05; }); await ready('coat'); await page.evaluate(h => { S.hold = h; S.load = .05; takeTool('knife6'); }, hold); await slide([.05, 4], [7.95, 4], 20); assert.ok(await page.evaluate(() => W.seams[0].k.coat.slice(0, 62).every(v => v)), 'the stroke was cut short'); await wait(200);
    await page.evaluate(() => { S.st = stepOf('coat'); W.seams[0].k.coat.fill(0); later = []; S.full = false; enter(S.st); S.demo = false; }); await wait(200); assert.deepEqual(await page.evaluate(() => needNow()), ['mud']); await pick('mud'); await wait(60); assert.deepEqual(await page.evaluate(() => [S.load, needNow(), S.tool, S.hold]), [1, null, 'knife6', hold]);
  }));
  test('a knife in hand is enough, and with them turned off nobody hears about them', () => play('laptop', { mode: 'guide', ...ON }, async ({ page, ready, pick, slide, wait }) => {
    await ready('bed'); await pick('knife6'); assert.equal(await page.evaluate(() => needNow()), null); const w = () => page.evaluate(() => mud.reduce((a, v) => a + v, 0)); await slide([4, 4], [6, 4]); await wait(80); assert.ok(await w() > 0);
    await page.evaluate(() => { opts.hawk = '0'; drawBench(); }); await ready('bed'); assert.deepEqual(await page.evaluate(() => [needNow()[0], there('pan'), there('hawk')]), ['knife6', false, false]);
  }));
  test('an empty pan never asks for anything once the mud is done', () => play('laptop', { mode: 'guide', ...ON }, async ({ page, ready, wait }) => {
    for (const step of ['sand', 'prime', 'nail', 'putty', 'trim']) { await ready(step); await page.evaluate(() => { S.hold = 'pan'; S.load = 0; }); await wait(120); assert.ok(!(await page.evaluate(() => needNow() || [])).some(t => ['mud', 'pan', 'hawk'].includes(t)), step); }
  }));
});
