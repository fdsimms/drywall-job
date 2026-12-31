// The radio, the light and Extras stand close to the wall. A touch at the wall's edge is always for the wall, and the buttons still work.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), { play } = require('./game');
describe('the edges of the wall', { concurrency: 3 }, () => {
for (const [screen, mode] of [['laptop', 'guide'], ['laptop', 'all'], ['phone', 'guide'], ['phone', 'all'], ['sideways', 'guide'], ['sideways', 'all'], ['small', 'guide'], ['tablet', 'guide'], ['big', 'all']])
  test(`${screen}, ${mode}`, () => play(screen, { mode, help: '0' }, async ({ page, ready, wait }) => {
    await ready('prime'); await page.evaluate(() => { S.can = 'primer'; takeTool('roller'); window.got = 0; addEventListener('pointerdown', () => { if (P) got++; }); });
    const look = () => page.evaluate(() => ({ got, room: $('radio').textContent + $('lamp').textContent, menu: panelOpen }));
    const spots = await page.evaluate(() => { const l = [], a = R.wx, b = a + FW * R.pf, c = R.wy, d = c + FH * R.pf; for (let i = 0; i <= 8; i++) { const x = a + (b - a) * i / 8, y = c + (d - c) * i / 8; l.push([x, c + 1], [x, d - 1], [a + 1, y], [b - 1, y], [x, c - 6], [x, d + 6]); } return l.map(([x, y]) => [Math.max(1, Math.min(R.w - 1, x)), y]); });
    for (const [x, y] of spots) { const a = await look(); await page.touchscreen.tap(x, y); await wait(25); const b = await look(); assert.deepEqual(b, { ...a, got: a.got + 1 }, `touch at ${x | 0}, ${y | 0}`); }
    for (const id of ['radio', 'lamp', 'xbtn']) { const a = await look(); await page.tap('#' + id); await wait(60); const b = await look(); assert.ok(b.room !== a.room || b.menu, `${id} did nothing`); if (b.menu) await page.evaluate(() => closePanel()); }
  }));
});
