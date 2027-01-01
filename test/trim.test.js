// The window, the door, their casing and the baseboard. The casing never comes with the door or the window: each piece is put up on its own.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
const ALL = { door: '1', win: '1', board: '1' }, TRIM = ['door', 'casing', 'board', 'nail'];
const seen = page => page.evaluate(() => ({ id: st().id, up: W.parts.filter(p => p.up).map(p => p.kind + (p.side ? ' ' + p.side : '')), all: W.parts.length, nails: W.nails.filter(m => m.done).length, of: W.nails.length, tool: S.tool, line: S.line }));
const settled = async (page, wait) => { for (let i = 0; i < 60 && await page.evaluate(() => !!H || S.full && st().id !== 'done' || drive.length > 0); i++) await wait(60); };

describe('the window, the door and the trim', { concurrency: 3 }, () => {
  test('every wall: the drywall goes around the holes, and nothing to do is ever inside one', () => play('laptop', {}, async ({ page }) => {
    const wrong = await page.evaluate(() => {
      const bad = [], hole = (x, y, m = 0) => W.ops.some(o => x > o.x - m && x < o.x + o.w + m && y > o.y - m && y < o.y + o.h + m);
      for (const mode of ['guide', 'all']) for (const door of ['0', '1']) for (const win of ['0', '1']) for (const board of ['0', '1']) for (let n = 0; n < 10; n++) {
        Object.assign(opts, { mode, door, win, board }); const say = s => bad.push([mode, door, win, board, n, s].join(' ')); begin(n); later = []; S.demo = false; if (FW !== (mode === 'guide' && door + win !== '11' ? 8 : 12)) say('width ' + FW); if (R.fw !== FW) say('not laid out again');
        if (W.ops.length !== +door + +win) say('holes'); for (const s of W.sheets) putUp(s);
        for (let y = 2; y < MH; y += 7) for (let x = 2; x < FW * PF; x += 7) if (!!on[y * MW + x] === hole((x + .5) / PF, (y + .5) / PF)) { say('drywall at ' + x / PF + ' ' + y / PF); y = MH; break; }
        for (const m of W.marks) if (hole(m.x, m.y, .1)) say('a screw in a hole'); for (const s of W.seams) { if (s.k.bed.length !== (s.b - s.a) * 8) say('seam length'); for (let u = s.a + .05; u < s.b; u += .1) if (s.h ? hole(u, s.at) : hole(s.at, u, .2)) { say('a seam in a hole'); break; } if (!s.by.length) say('a seam between nothing'); }
        for (const s of W.sheets) if (!W.marks.some(m => m.s === s)) say('a sheet with no screws'); for (const p of W.parts) if (p.x < 0 || p.x + p.w > FW + .001 || p.y + p.h > FH + .001) say('trim off the wall');
        const c = W.parts.filter(p => p.side); if (c.length !== 3 * door + 4 * win) say('casing ' + c.length); for (const a of W.nails) for (const b of W.nails) if (a !== b && Math.hypot(a.x - b.x, a.y - b.y) < .4) say('nails too close');
      } return bad;
    }); assert.deepEqual(wrong, []);
  }));
  for (const [screen, mode] of [['phone', 'guide'], ['laptop', 'guide'], ['sideways', 'all'], ['small', 'few']]) test(`${screen}, ${mode}: one piece for one touch, and the casing is separate`, () => play(screen, { mode, ...ALL, help: '0' }, async ({ page, ready, pick, tap, wait }) => {
    assert.equal((await seen(page)).id, 'window'); const spot = () => page.evaluate(() => { const p = nextSpot(); return [p.x, p.y]; });
    await tap(...await spot()); await settled(page, wait); let s = await seen(page); assert.deepEqual([s.id, s.up], ['hang', ['win']]);
    await ready('door'); s = await seen(page); assert.deepEqual([s.id, s.tool, s.up], ['door', null, ['win']]); await tap(...await spot()); await settled(page, wait); s = await seen(page); assert.deepEqual([s.id, s.up], ['casing', ['door', 'win']], 'no casing came with the door');
    for (let n = 1; n <= 7; n++) { await tap(...await spot()); await settled(page, wait); s = await seen(page); assert.equal(s.up.length, 2 + n, 'one touch, one piece'); } assert.equal(s.id, 'board');
    for (let n = 1; n <= 2; n++) { assert.equal(s.id, 'board'); await tap(...await spot()); await settled(page, wait); s = await seen(page); } assert.equal(s.id, 'nail'); assert.equal(s.up.length, s.all); assert.equal(s.nails, 0);
    if (mode !== 'guide') await page.evaluate(() => S.have.add('nails')); await pick('hammer');
    const m = await page.evaluate(() => { const m = trimLeft()[3]; return [m.x, m.y]; }), screws = await page.evaluate(() => W.screws.length); await tap(...m); await wait(700); await settled(page, wait); s = await seen(page); assert.equal(s.nails, 1, 'one touch, one nail');
    await tap(await page.evaluate(() => W.ops[0].x > 5 ? 5.9 : 6.1), 4.6); await wait(700); s = await seen(page); assert.deepEqual([s.id, s.nails, await page.evaluate(() => W.screws.length)], ['nail', 1, screws], 'a touch on the wall puts nothing in it');
    for (let n = 2; n <= s.of; n++) { await tap(...await page.evaluate(() => { const m = trimLeft()[0]; return [m.x, m.y]; })); await wait(560); await settled(page, wait); } s = await seen(page); assert.deepEqual([s.id, s.nails], ['done', s.of]);
  }));
  test('doing all the work yourself: a piece goes up where it belongs, and back on the floor when it is let go anywhere else', () => play('laptop', { ...ALL, self: '1' }, async ({ page, ready, slide, wait }) => {
    await ready('door'); for (let n = 0; n < 10; n++) {
      const [a, b, far] = await page.evaluate(() => { const p = nextSpot(), s = nextSheet(), x = s.x + s.w / 2; return [[p.x, p.y], [x + .3, s.y + s.h / 2 - .2], [x > 6 ? x - 4 : x + 4, 2.5]]; }), up = (await seen(page)).up.length;
      if (n < 3) { await slide(a, far, 14); await wait(100); await settled(page, wait); assert.equal((await seen(page)).up.length, up, 'let go in the wrong place'); }
      await slide(a, b, 14); await wait(100); await settled(page, wait); assert.equal((await seen(page)).up.length, up + 1); await wait(900);
    } assert.equal((await seen(page)).id, 'nail');
  }));
  test('a tool they pick up still works while there is trim to put up, and the trim can still be picked up', () => play('laptop', { ...ALL }, async ({ page, ready, pick, slide, tap, wait }) => {
    await ready('casing'); await pick('knife6'); const mud = () => page.evaluate(() => mud.reduce((n, v) => n + v, 0)), was = await mud(); await slide([5, 6], [7, 6]); await wait(80); assert.ok(await mud() > was); assert.equal(await page.evaluate(() => !!H), false);
    await tap(...await page.evaluate(() => { const p = nextSpot(); return [p.x, p.y]; })); await settled(page, wait); assert.equal((await seen(page)).up.filter(p => p.startsWith('case')).length, 1);
  }));
  test('a wall that is left and gone back to keeps its window, its door and its trim', () => play('laptop', { ...ALL }, async ({ page, ready }) => {
    for (const step of ['screw', 'bed', 'spots', 'sand', 'prime', 'edges', 'paint', ...TRIM]) for (const n of [0, 1]) {
      await ready(step); const r = await page.evaluate(([step, n]) => {
        const look = () => JSON.stringify([st().id, FW, R.fw, W.ops, W.parts.map(p => p.up), W.nails.map(m => m.done), W.sheets.map(s => s.up), edgeGaps().length, W.screws.length]);
        if (n) { const q = W.parts.find(p => p.kind === CARRY[step]); if (q) place(q); const m = trimLeft()[0]; if (m) m.done = true; enter(nextUp()); }
        S.demo = false; lastKept = ''; keepWall(); const was = look(), hues = paintFeet(), d = findWall(); Object.assign(opts, { door: '0', win: '0' }); putBack(d); const now = look(), h2 = paintFeet(); Object.assign(opts, { door: '1', win: '1' }); return [was, now, hues, h2];
      }, [step, n]); assert.equal(r[1], r[0], `${step} ${n}`); assert.equal(r[3], r[2], `the paint, ${step} ${n}`);
    }
    const old = await page.evaluate(() => { const d = findWall(); delete d.add; delete d.put; putBack(d); return [W.ops.length, FW, R.fw, W.sheets.length]; }); assert.deepEqual(old, [0, 8, 8, 2], 'one kept from before there were any');
  }));
  test('turning them on and off: a wall that is started keeps its door and window', () => play('laptop', {}, async ({ page, wait }) => {
    const set = (k, v) => page.evaluate(([k, v]) => { openPanel('extras'); document.querySelector(`#extras [data-set="${k}"] [data-v="${v}"]`).click(); closePanel(); later = []; S.demo = false; return [st().id, W.ops.map(o => o.k).join(), FW]; }, [k, v]);
    assert.deepEqual(await set('win', '1'), ['window', 'win', 8]); assert.deepEqual(await set('door', '1'), ['window', 'door,win', 12]); assert.deepEqual(await set('win', '0'), ['hang', 'door', 8]);
    await page.evaluate(() => { putUp(W.sheets[0]); }); assert.deepEqual(await set('door', '0'), ['hang', 'door', 8]); await page.evaluate(() => begin(S.wallN + 1)); assert.equal(await page.evaluate(() => W.ops.length), 0);
    for (const [k, id] of [['door', 'door'], ['win', 'casing'], ['board', 'board']]) { await page.evaluate(k => { openPanel('extras'); document.querySelector(`[data-try="${k}"]`).click(); }, k); await wait(100); assert.equal(await page.evaluate(() => st().id), id, 'Try it now, ' + k);
      assert.equal(await page.evaluate(() => { later = []; S.demo = false; for (const p of W.parts) place(p); W.nails[0].done = false; enter(nextUp()); takeTool('hammer'); const q = needNow(); takeTool('finish'); return [q && q.join(), S.tool, needNow()].join('|'); }), 'finish|hammer|', 'the hammer asks for the trim nails once, and stays in hand'); }
    await page.evaluate(() => { openPanel('extras'); document.querySelector('[data-try="board"]').click(); });
    assert.equal((await set('board', '0'))[0], 'done', 'the casing on that wall is already nailed'); assert.equal((await set('board', '1'))[0], 'board');
  }));
  for (const [screen, mode, job] of [['laptop', 'guide', 'all'], ['phone', 'guide', 'hang'], ['laptop', 'all', 'mud']]) test(`${screen}, ${mode}, ${job}: a whole wall, from the start to the end`, () => play(screen, { mode, job, ...ALL, help: '0', boxes: '0' }, async ({ page, slide, pick, tap, wait }) => {
    const end = Date.now() + 170e3, ids = [];
    for (;;) {
      const g = await page.evaluate(() => {
        const id = st().id, need = needNow(), o = { id }; if (id === 'done') return { id, end: true }; if (S.pick) return { id, color: true }; if (S.full || S.demo || H) return o; if (CARRY[id]) { const p = nextSpot(); return { id, tap: [p.x, p.y] }; } if (need && need.length) return { id, tool: need[0] };
        if (id === 'screw' || id === 'nail') { const m = openMarks()[0]; return m ? { id, tap: [m.x, m.y] } : o; } if (id === 'spots') { const c = spotsLeft(key())[0]; return c ? { id, from: [c.x, Math.max(.05, c.y - .6)], to: [c.x, Math.min(7.95, c.y + .6)] } : o; }
        if (AREA.has(id) || ['scrape', 'edges', 'vacuum'].includes(id)) { const r = id === 'sand' ? sandRun(T) : id === 'edges' ? edgeRun(T) : id === 'vacuum' ? vacRun() : id === 'scrape' ? strayRun(T) : primeRun(T); return r ? { id, from: [r.x0, r.y0], to: [r.x1, r.y1] } : o; }
        const q = nextGap(); if (!q) return o; const [s, a, b] = q; return s.h ? { id, from: [a, s.at], to: [b, s.at] } : { id, from: [s.at, a], to: [s.at, b] };
      });
      if (ids[ids.length - 1] !== g.id) ids.push(g.id); if (g.end) break; assert.ok(Date.now() < end, 'stuck: ' + ids.join(' '));
      if (g.color) await page.tap('#colors button:nth-child(4)'); else if (g.tool) { await pick(g.tool); await wait(60); } else if (g.tap) { await tap(...g.tap); await wait(50); } else if (g.from) await slide(g.from, g.to, 7); else await wait(60);
    }
    const s = await seen(page); if (job !== 'hang') { assert.equal(s.up.length, s.all); assert.equal(s.nails, s.of); } else assert.deepEqual(s.up, ['win']);
    assert.ok(job === 'mud' ? ids[0] === 'bed' : ids[0] === 'window' && ids[1] === 'hang', ids.join(' ')); if (job !== 'hang') assert.deepEqual(ids.slice(-5), [...TRIM, 'done']);
  }));
});
