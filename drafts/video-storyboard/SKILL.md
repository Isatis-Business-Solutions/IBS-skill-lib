---
name: video-storyboard
description: Step 3 of the video-edit workflow — turn the transcript of a recording into a storyboard of beats, each tied to spoken words, with still images of what the viewer sees, for the user to approve before anything is rendered. Use for "storyboard bij deze opname", "beats", "welke graphics waar", "plan the motion graphics", "storyboard this footage", or when a video-edit project has a cut but no approved storyboard. For planning a video before anything is filmed, use ibs-storyboard instead.
---

# Storyboard

Stills are cheap, frames are not: this is where the user steers the look. Render no video in this step. Needs
`transcript.json` and `cut.json` (see `video-rough-cut`); the cut does not have to be approved yet.

1. **Find the beats.** Read `brief.md`, the chosen template (`templates/<name>/STYLE.md`) and
   `node tools/words.mjs projects/<name> --all`. A beat is one idea with one picture. It starts where the idea starts, on
   a word. A guide: 5 to 15 seconds, shorter in the hook. A 10-minute video has about 50.
2. **Choose the picture per beat.** `footage`: the speaker as filmed, when the person or the feeling carries it.
   `graphic`: anything designed, including the speaker with something beside or over them, or b-roll. Use a graphic
   when it shows what words alone do not: a structure, a number, a product, a contrast. Vary the layout, and return
   to the face. Something that illustrates nothing is left out.
3. **Write `projects/<name>/beats.json`:**
   ```json
   {"beats": [
     {"id": "hook", "title": "The promise", "words": [0, 21], "kind": "footage", "visual": "Speaker full frame"},
     {"id": "problem", "title": "Files everywhere", "words": [22, 61], "kind": "graphic", "visual": "Speaker right; left three stacked files that slide in on 'mail', 'chat' and 'drive'",
      "wording": ["mail", "chat", "drive"]}
   ]}
   ```
   `words` are the first and last word number. Together the beats cover every word once, in order, also the words that
   are cut now. `visual` says what the viewer sees and what moves on which word. `wording` is the exact text on screen (`[]` for none),
   so the user can correct spelling now. Ids: lowercase, digits, hyphens.
4. **Style once.** Put colours, fonts and logos in `shared/style.css` and use it in the boards and later in the beats.
5. **Draw a board per graphic beat:** `storyboard/<id>.html`, one full frame at project size, the state at its fullest
   moment. A second state only when it differs much: `<id>--2.html`. Use `<id>.frame.jpg` (made by the next command) for the
   speaker. Text on screen is short, large enough for a phone, and spelled as it will appear.
6. **Check.** `node tools/beats.mjs projects/<name>` must give no errors. `node tools/stills.mjs projects/<name>`, then look at every
   still: readable, nothing over the face, nothing cut off, one style.
7. **Hand over** in the player's Storyboard tab. Ask the user to be picky now, per beat. Handle notes, redo the stills of
   those beats (`stills.mjs projects/<name> <id>`), and ask again.

Done when `approve.mjs` says `storyboard approved`. Only then `video-beats`.
