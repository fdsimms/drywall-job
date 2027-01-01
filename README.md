# Drywall job

A hands-on drywall game for a touch screen: hang the sheets, screw them off, tape and mud the seams, sand, vacuum up the dust, prime and paint, then put in
the door, the casing and the baseboard, nail them on, fill the holes, caulk and paint the trim. There's no score, no timer and no way to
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

**Free hand** (in Extras) stops the knives, the tape and the brush from pulling over to the nearest line. Tape is stuck down where they let go of it.

With a mouse, the tool stays at the pointer. Click to put in a screw or a nail, and hold the button down to spread, sand or paint.

The tools are in three toolboxes: drywall, finish carpentry and painting. Touch one to open it. The vacuum stands by itself. The hammer is in two of them.
The finish carpentry toolbox is only there on a wall with trim.

What's done is kept in the browser for 12 hours, so a wall can be left and gone back to.

**Extras** has things to try, each with its own switch:

| | |
|---|---|
| Do all the work yourself | The tools only work right where they're put, and there's no "Watch first". Off to start |
| Free hand | Nothing pulls over to the lines. Off to start |
| Door | Goes in after the painting. Its casing doesn't come with it: each piece is put up around it, then nailed on |
| Window | Goes in first, with the drywall cut to go around it. Its casing goes up after the painting, a piece at a time |
| Baseboard | Goes along the bottom of the wall, up to the door's casing |
| Air nailer | Nails the trim on, one touch for each nail. The hammer and trim nails do it too, and when this is off they're the only way |
| Nail holes and caulk | Nails put in with the hammer are set with the nail set. Then putty for the holes, sandpaper for the putty, and caulk where the trim meets the wall |
| Painting the trim | Paint the window, the casing and the baseboard with a 2-inch brush, then the door in a color of its own. When it's off, the trim is white already |
| Hawk and mud pan | Hold one while the joint compound goes on. It gets emptier, and the joint compound fills it again |
| Painting | Pick a color and paint the wall after the primer |
| Brush for the edges | Paint along the ceiling, down the corners and along the bottom with a brush. The roller does the rest. When it's off, the roller does all of it |
| Dust and vacuum | Sanding leaves dust on the floor, to vacuum up before the primer |
| Toolboxes | When it's off, every tool is out at once |
| Work light | Shines across the wall from the side, so the bumps show |
| Radio | Plays old songs, once it's touched |
| Spray texture | Goes on after the sanding, and a knife flattens it. Off to start |

A wall that's been started keeps its door and window. With both, the first wall is 12 feet wide instead of 8.

The same menu can hide the Extras button. **Helper settings** has the rest (which steps, which wall, spoken directions, sounds, left-handed). To open it, hold the gear at the top left for
3 seconds, so that it doesn't open by accident.

## Change it

Everything is in `index.html`, in parts marked `// ==== name ====`: settings, the wall, the steps, what a hand does, drawing, the clock. `opts` near the top of the
script has every setting and how it starts.

```bash
npm install && npx playwright install chromium   # once, for the tests
npm test       # plays the game in a browser: every tool at every step, whole walls, every edge of the wall. About 25 minutes
```

- **The game never finishes a step for anyone.** Every screw and every stretch that's lit is left for the person to do.
- **The screw gun and the hammer only work where they're put**: on a circle that's touched, or where they stop. Sliding past circles used to drive all of them (`test/gun.test.js`).
- **Once a piece of trim is up, the wall behind it counts as gone** (`place()`), so nothing left to sand or paint is ever hidden (`test/trim.test.js`).
- **The older tests play on a wall with no door, window, baseboard, hawk or pan** (`test/game.js`). A test that needs them turns them on.
- **What's drawn on the trim and what counts as done come from the same map** (`face()`, 32 spots to a foot), so bare wood that shows is never counted as painted (`test/finish.test.js`).
- **The pan only empties in the steps that need mud, and never in the middle of a stroke** (`stepHold()`).
- **A tile's name gets smaller when it's too long for the tile** (`fitWords()`), so a new tool doesn't need a short name.
- **Two passes of the roller or the brush that all but meet are joined** (`THIN`, `test/edges.test.js`). Their edges are rough, so they left a dotted line that was too thin to count as unpainted.
- **A stroke of mud is one shape.** Each spot keeps how near the middle of the blade came to it, so a curve has no corners in it (`under1()`, `test/mud.test.js`).
- **The tests drag with a real touch**, because a mouse works the game in its own way (`hover()`, `test/mouse.test.js`).
- **The roller leaves a strip bare along each edge while the brush is on** (`EDGE`), and only the brush does it. Every bit of the wall has to be reached by one or the other
  (`test/cleanup.test.js`).
- **A tool that's asked for can be in a toolbox that's shut.** `via()` says which one to open first (`test/toolboxes.test.js`).
- **The buttons in the room are close to the wall**, and a phone gives a touch to the nearest button. `down()` gives it back to the wall (`test/edges.test.js`).
- **Don't draw an SVG on the canvas with a shadow.** iPhones cut the shadow off or draw it twice. `pic()` turns each tool into a picture first.
- The songs on the radio are in the public domain, and the game plays them itself. There are no sound files.
