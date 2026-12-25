# When a step skill is not installed

The minimum per step. The step skills give the full guidance.

- **Rough cut:** `tools/.venv/bin/python tools/transcribe.py <p> --language <code>`, `node tools/roughcut.mjs <p>`, read the
  transcript and set `keep: false` on retakes in `cut.json`, open the player, wait for approval.
- **Storyboard:** write `beats.json` (`{"beats":[{"id","words":[first,last],"kind":"footage"|"graphic","visual","wording":[]}]}`; the
  beats cover every word once), draw `storyboard/<id>.html` per graphic beat, run `beats.mjs` and `stills.mjs`.
- **Edit:** one HyperFrames composition per graphic beat in `beats/<id>/index.html`, with `data-beat-length` after
  `data-duration`, `footage.mp4` for the speaker and `BEAT.at("word")` for timing. `render-beats.mjs`, look at
  `frames.mjs`, open the player.
- **Sound:** `sound.json` with cues on beats and words, only files the user kept; `mix.mjs`.
- **Final:** `final.mjs --probe`, then `final.mjs`.
