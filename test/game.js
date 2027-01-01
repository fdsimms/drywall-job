// Opens the game in a browser for the tests, and puts up a wall that's ready for any step.
const { chromium } = require('playwright');
const path = require('path');
const GAME = 'file://' + path.join(__dirname, '..', 'index.html');
const SCREENS = { laptop: { width: 1366, height: 768 }, phone: { width: 402, height: 760 }, sideways: { width: 844, height: 390 }, small: { width: 320, height: 568 }, tablet: { width: 820, height: 1180 }, big: { width: 1920, height: 1080 } };

// settings: the game's own `opts`, such as { mode: 'all', texture: '1' }
async function play(screen, settings, what) {
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ viewport: SCREENS[screen], hasTouch: true })).newPage(), errors = [];
    page.setDefaultTimeout(9000);
    page.on('pageerror', e => errors.push(e.stack));
    await page.addInitScript(o => localStorage.setItem('drywall-job', JSON.stringify(o)), { mode: 'guide', door: '0', win: '0', board: '0', nailer: '0', fill: '0', trim: '0', hawk: '0', ...settings });
    await page.goto(GAME);
    await page.evaluate(m => startUp(m), (settings && settings.mode) || 'guide');
    await page.waitForTimeout(200);
    const at = (x, y) => page.evaluate(([x, y]) => [R.wx + x * R.pf, R.wy + y * R.pf], [x, y]);      // feet on the wall to a point on the screen
    const tap = async (x, y) => page.touchscreen.tap(...await at(x, y));
    const cdp = await page.context().newCDPSession(page), spot = { x: 0, y: 0, on: false }, touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points ? [{ x: spot.x, y: spot.y, id: 1 }] : [] });
    const finger = {                                                 // the same calls as page.mouse. A mouse works the game in its own way (mouse.test.js)
      move: async (x, y) => { spot.x = x; spot.y = y; if (spot.on) await touch('touchMove', 1); }, down: async () => { spot.on = true; await touch('touchStart', 1); }, up: async () => { spot.on = false; await touch('touchEnd'); },
    };
    const slide = async (from, to, steps = 10) => {
      const a = await at(...from), b = await at(...to);
      await finger.move(...a); await finger.down();
      for (let i = 1; i <= steps; i++) { await finger.move(a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps); await page.waitForTimeout(14); }
      await page.waitForTimeout(100); await finger.up();
    };
    const pick = async id => {                                      // opening its toolbox first, if it's in one
      const box = await page.evaluate(id => via([id])[0], id);
      if (box !== id) await page.tap(`#bar [data-t="${box}"]`);
      return page.tap(`#bar [data-t="${id}"]`);
    };
    const wait = ms => page.waitForTimeout(ms);
    const result = await what({ page, at, tap, slide, finger, pick, wait, ready: step => ready(page, step) });
    if (errors.length) throw new Error(errors.join('\n'));
    return result;
  } finally { await browser.close(); }
}

// A new wall with every step before this one done, by the game's own functions. Answers with the step it's really on.
const ready = (page, step) => page.evaluate(step => {
  later = []; auto = []; drive = []; H = P = null; S.demo = S.full = false; S.chose = S.tool = null; pickDone(); S.hue = S.tint = S.dhue = S.dip = S.hold = null; S.load = 1; S.can = 'primer';
  S.shown = new Set(STAGES.map(s => s.id)); S.st = 0; newWall(0); for (const s of W.sheets) putUp(s); for (const p of W.parts) if (p.kind === 'win') place(p); S.have = new Set(SUPPLIES);
  const order = ['screw', 'bed', 'tape', 'coat', 'spots', 'wide', 'spots2', 'final', 'sand', 'vacuum', 'texture', 'prime', 'edges', 'paint', 'door', 'casing', 'board', 'nail', 'set', 'putty', 'rub', 'caulk', 'trim', 'pdoor'], n = order.indexOf(step);
  for (const q of order.slice(0, n < 0 ? 99 : n)) {
    if (q === 'screw') { for (const m of [...W.marks]) if (!m.done) setScrew(m.x, m.y); S.st = stepOf('bed'); }
    else if (q === 'tape') for (const s of W.seams) { layTape(s, s.a, s.b); s.k.tape.fill(1); }
    else if (q === 'sand') { smoothAll(); if (xt('vac')) for (let x = .1; x < FW; x += .2) for (let i = 0; i < 7; i++) fall(x, .22); }
    else if (q === 'vacuum') noDust();
    else if (q === 'texture') { if (xt(q)) { texOn = true; for (let i = 0; i < N; i++) sprayCell(i, i % MW, i / MW | 0, 1); } }
    else if (q === 'prime') prm.fill(1);
    else if (q === 'edges') { if (there('brush')) { S.hue = 3; S.can = 'paint'; S.tool = 'brush'; for (const g of edgeGaps()) { const l = edgeLine(g, g.a, g.b); primeAt(l.x0, l.y0, l.x1, l.y1, true, true); } } }
    else if (q === 'paint') { if (xt(q)) { S.hue = 3; S.can = 'paint'; pnt.fill(1); hue.fill(3); } }
    else if (CARRY[q]) { for (const p of W.parts) if (p.kind === CARRY[q]) place(p); }
    else if (q === 'nail') for (const m of W.nails) m.done = true;
    else if (q === 'set') for (const m of W.nails) m.sunk = xt('fill');
    else if (q === 'putty') for (const m of W.nails) m.full = xt('fill');
    else if (q === 'rub') for (const m of W.nails) m.flat = xt('fill');
    else if (q === 'caulk') { if (xt('fill')) for (const b of W.beads) b.k.fill(1); }
    else if (q === 'trim' || q === 'pdoor') { if (xt('trim')) { if (q === 'trim') S.tint = 6; else S.dhue = 3; for (const p of coatParts(q)) { face(p); p.g.fill(q === 'trim' ? 7 : 4); count(p); } } }
    else if (q.startsWith('spots')) { S.tool = 'knife6'; for (const c of [...W.screws]) if (!c.near) { newStroke(); pull(c.x * PF, (c.y - .34) * PF, c.x * PF, (c.y + .34) * PF, { ...blade(q), own: true }); coverUp(c, q); } }
    else { S.tool = 'knife12'; for (const s of W.seams) { newStroke(); s.h ? pull(s.a * PF, s.at * PF, s.b * PF, s.at * PF, blade(q)) : pull(s.at * PF, s.a * PF, s.at * PF, s.b * PF, blade(q)); s.k[q].fill(1); } }
  }
  touch(0, 0, MW, MH); S.tool = S.chose = null; enter(nextUp()); return key();
}, step);

module.exports = { play, SCREENS };
