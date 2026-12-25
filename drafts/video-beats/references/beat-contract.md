# Contract for a beat

A beat is a small HyperFrames composition in its own folder. Copy `beat.html` and set the project's size
(`project.json`) in the CSS and in `data-width` and `data-height`.

**Written for you at every render; do not edit:** `gsap.min.js`, `footage.mp4` (the speaker during this beat, no sound),
`beat.js` (`window.BEAT`), and a copy of `projects/<name>/shared/` as `shared/`.

- **Length.** Put `data-beat-length` directly after `data-duration` on the root and on every clip that lasts the whole beat.
  The render fills in the real length; the number you write there does not matter.
- **Time.** `BEAT.at("word")` is the second at which that word starts in this beat; `BEAT.at("word", 2)` its second time.
  `BEAT.duration` is the length, `BEAT.words` all words. No loose seconds for anything that belongs to speech. If a trim removes
  the word, the render stops and names it: choose another word.
- **Movement.** One paused GSAP timeline, registered as `window.__timelines.main`. Everything visible follows from the timeline: no
  `Math.random()`, `Date.now()`, timers, CSS transitions, endless repeats or loading from the internet.
- **Elements.** Timed elements have `class="clip"`, `data-start`, `data-duration` and an `id`. Animate a child, not the clip's
  own visibility. Animate transforms and opacity, not `left`, `top` or `width`.
- **Edges.** A beat butts against its neighbours. Let the first frame look right by itself, and be finished moving just
  before the end; a crossfade between two beats is not possible, so give the entrance to the second beat.
- **Files.** Images, fonts and b-roll for one beat go in its folder; for all beats in `shared/`. Load fonts with `@font-face`.
- **Sound.** None here. Voice, effects and music are added in the mix.
