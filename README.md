# Drywall job

A hands-on drywall game for a touch screen: hang the sheets, screw them off, tape and mud the seams, sand, prime and paint. There's no score, no timer and no way to
get it wrong. It works on a touch-screen laptop, a tablet or a phone, and with a mouse.

It's one HTML file, with nothing to install and nothing to build.

## Play it

GitHub Pages serves `index.html`. On an iPhone or iPad, Share, then Add to Home Screen, opens it without the browser's bars.

To run it from a copy on a computer, open `index.html`, or:

```bash
npm start      # then http://localhost:5173
```

## How it plays

**Start** shows each step first ("Watch first"), then a hand points at the one thing to touch next. **Start a bigger wall on your own** has more sheets and every tool and
supply to pick from. Any tool works at any time in both.

What's done is kept in the browser for 12 hours, so a wall can be left and gone back to.

**Extras** has things to try, each with its own switch:

| | |
|---|---|
| Do all the work yourself | The tools only work right where they're put, and there's no "Watch first". Off to start |
| Painting | Pick a color and roll it on after the primer |
| Work light | Shines across the wall from the side, so the bumps show |
| Radio | Plays old songs, once it's touched |
| Spray texture | Goes on after the sanding, and a knife flattens it. Off to start |

The same menu can hide the Extras button. **Helper settings** has the rest (which steps, which wall, spoken directions, sounds, left-handed). To open it, hold the gear at the top left for
3 seconds, so that it doesn't open by accident.

## Change it

Everything is in `index.html`, in parts marked `// ==== name ====`: settings, the wall, the steps, what a hand does, drawing, the clock. `opts` near the top of the
script has every setting and how it starts.

```bash
npm install && npx playwright install chromium   # once, for the tests
npm test       # plays the game in a browser: every tool at every step, whole walls, every edge of the wall. A few minutes
```

- **The game never finishes a step for anyone.** Every screw and every stretch that's lit is left for the person to do.
- **The screw gun and the hammer only work where they're put**: on a circle that's touched, or where they stop. Sliding past circles used to drive all of them (`test/gun.test.js`).
- **The buttons in the room are close to the wall**, and a phone gives a touch to the nearest button. `down()` gives it back to the wall (`test/edges.test.js`).
- **Don't draw an SVG on the canvas with a shadow.** iPhones cut the shadow off or draw it twice. `pic()` turns each tool into a picture first.
- The songs on the radio are in the public domain, and the game plays them itself. There are no sound files.
