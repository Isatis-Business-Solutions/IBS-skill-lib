---
name: video-beats
description: Step 4 of the video-edit workflow — build the approved storyboard as motion graphics with HyperFrames, one clip per beat so a change re-renders only that beat, have a fresh agent check the frames, and work through the user's notes in the browser player. Use for "bouw de edit", "motion graphics maken", "render de beats", "verwerk mijn notities", "build the approved storyboard", "I left notes", or when a video-edit project has an approved rough cut and storyboard.
---

# Edit, beat by beat

Needs `roughcut` and `storyboard` approved; `render-beats.mjs` stops otherwise. Footage beats need no work: they are
cut automatically. If the `hyperframes` skill is installed, read it for the composition rules (it ships with
HyperFrames); its project layout and usage reports do not apply here.

1. **Build** `projects/<name>/beats/<id>/index.html` for every graphic beat, from the approved board. Start from
   `references/beat.html`. The contract is in `references/beat-contract.md`; read it before the first beat.
2. **Render.** `node tools/render-beats.mjs projects/<name>` renders what changed, joins everything and makes the preview.
   Start with one beat to prove the style, then the rest.
3. **Have it checked by someone who did not build it.** Run `node tools/frames.mjs projects/<name>` and give a fresh sub-agent the
   contact sheets (`build/check/<id>.jpg`), `beats.json` and the boards, not your reasoning. It reports per beat: text cut off or
   overlapping, something over the face, empty or half-built frames at the start or end, contrast, spelling, difference
   from the approved board. No sub-agents available: do it yourself, beat by beat, against that list. Fix and check
   again.
4. **Hand over** in the Edit tab: play, jump to a beat, leave a note at the exact second.
5. **Work through the notes** when the user says they are ready. Change `beats/<id>/index.html`, render, look at the
   frames, close the note with a reply. A new idea for a beat goes back to its board first: redraw it, show it,
   then build. A trim is still possible: the user approves the rough cut again and only the beats it touches render.
6. **Vague note?** Offer two or three editing terms with what they do (punch-in, whip pan, match cut, stagger, hold),
   or point to the HyperFrames catalog (https://hyperframes.heygen.com/catalog) to pick an example.

Done when `approve.mjs` says `edit approved`. Next: `video-sound`.
