# Improvements for the product-slider-hero skill

Findings from building and testing the VarVarLinks slider, written so they can be moved into the skill. Each one names the file to change. The working code is in this repo: `site/components/ComponentSlider.tsx` (the `limits` function) and `site/scripts/qa-motion.mjs` (the test).

**Status:** applied to the skill as version 1.1.0 and tested on its template. There, pieces are first moved out of the menu and button rows, so they keep their full motion, and the travel limit is the backstop. The original skill is kept as a separate backup.

## What went wrong

The first test suite passed while the slider still had overlaps. It checked pieces against text and controls with the slides standing still, at 390, 768 and 1440 px. A test that covered motion and more widths found these:

| Found at | State | Problem |
|---|---|---|
| 320 to 360 px | Standing still | Shop button on the pause button, up to 43.5 px |
| 320 to 344 px | Floating | A piece touching a three-line description, up to 11 px |
| 320 to 390 px | Slide change | Shop button sliding under the controls |
| 1000 to 1440 px | Slide change | An entering piece crossing the description, up to 54 px |
| 1280 to 1920 px | Floating and slide change | A piece touching the controls, up to 15 px |
| 1920 px | Standing still | The tall product cropped, because the stage height is capped but the product width was not |

## Lessons

1. **A still slide proves nothing about a moving one.** Test at rest, through the whole float cycle, and through every slide change in both directions.
2. **Parallax needs a limit.** The wipe moves each layer by a share of the screen width (up to 75% for the far layer). Nothing stopped a layer from crossing the text on the way. Nudging positions only fixes one width.
3. **Test text against controls.** Checking only pieces misses the most common phone failure, which is the button and the arrows running out of room.
4. **Test both sides of every breakpoint, and 320 px.** Failures sat at 320, 344, 359 and 1280 px, between the sizes being tested.
5. **Size the product and the stage by the same cap.** If the stage stops growing at a maximum height, the product must stop too.
6. **Prove the detector works.** Move a piece and a button into the wrong place during the test and expect a report. A checker that never fails is not evidence.
7. **Say what was tested.** "All checks passed" should name the sizes and states covered.

## Changes to make in the skill

### `assets/slider-template.html`: limit layer travel

The template moves layers with `setLayers(A, …)` and `setLayers(B, …)` and no limit, the same pattern that failed here. The skill's own template had the flaw too: the new test found its blurred corner piece crossing the menu.

Before the first frame of a wipe, measure how far each layer can move before it reaches the text or controls. Clamp every shift to that range.

```js
const CLEAR = 8, FLOAT = 12; // clear space, and room for the float animation, in px
function limits(parts, obstacles) {
  let lo = -Infinity, hi = Infinity;
  for (const a of parts) for (const b of obstacles) {
    if (a.top - FLOAT >= b.bottom || a.bottom + FLOAT <= b.top) continue; // different rows never meet
    if (b.left >= a.right) hi = Math.min(hi, Math.max(0, b.left - a.right - CLEAR));
    if (b.right <= a.left) lo = Math.max(lo, Math.min(0, b.right - a.left + CLEAR));
  }
  return { lo, hi };
}
const shift = Math.min(hi, Math.max(lo, wanted));
```

- For pieces and the product, the obstacles are the text and the controls.
- For the text layer, the obstacles are the controls.
- Measure all of it once, before anything moves. Reading positions during the wipe costs frames.
- Where there is room, the motion is unchanged. Where there is none, the layer stays still and the wipe reveals it in place.

### `scripts/qa.mjs`: add a motion check

Port `site/scripts/qa-motion.mjs`. To reuse it, change the selectors at the top of `probe` to match the page. The method:

1. Install a fake clock (`page.clock.install()`) and advance it in 48 ms steps, so every run samples the same frames.
2. Pause the float animations and set `currentTime` through a full cycle.
3. Run every slide change: next, previous, and tab jumps. Do each at both ends of the float.
4. Read `clip-path` on both slides and compare only the part that is visible. Without this, hidden parts are reported as collisions.
5. Compare pieces, product, giant word, description, button, controls, tabs and stage edges.
6. Grow blurred pieces by twice the blur radius, because the glow extends past the box.
7. Assert that enough frames were caught mid-wipe. A test that samples too late passes for the wrong reason.
8. Add a resting sweep every 5 px from 320 to 480, then every 20 px to 1440, plus 1600 and 1920.

Here that is 24 screen sizes and 9,672 frames in about a minute.

### `references/build-spec.md`: small phone rules

- The bottom row holds the shop button and three controls. Budget it at 320 px: 320 minus side padding, minus the controls, minus 8 px of clear space is what the button may use.
- Under 400 px, tighten the controls to 44 px wide with 4 px gaps and reduce button padding. Under 360 px, drop the arrow icon from the button.
- Keep every target at least 44 px.
- Keep the description to two lines at 320 px, or leave room for three.
- Give the product `min(<share of width>, <px at the stage's maximum height>)`.

### `SKILL.md`: Phase 5

- Replace the QA size line with: 320, 344, 360, 375, 390, 412 and 430 px phones, both sides of each breakpoint, 667×375 and 844×390 landscape, 768 and 820 tablets, 1024, 1280, 1440 and 1920.
- Add to the clean list: `motion` at every size, and the detector's own failure test.
- Change "nudge any flagged piece" to: fix motion overlaps with travel limits first, then nudge only what still overlaps at rest.
- Add a rule for reporting: list the sizes and states that were tested, and anything that was not.

### `references/lessons.md`

Add the seven lessons above under "Layout and type".
