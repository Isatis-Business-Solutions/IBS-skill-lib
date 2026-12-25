---
name: video-rough-cut
description: Step 2 of the video-edit workflow — transcribe a talking recording with a time per word, cut dead air, filler words and failed takes, and let the user trim the result in the browser player until the timing is approved. Use for "ruwe montage", "rough cut", "haal de stiltes eruit", "stopwoorden weghalen", "knip de versprekingen", "remove dead air", "trim this recording", or when a video-edit project has footage but no approved cut. Needs a video-edit workspace.
---

# Rough cut

Only timing and sound; no graphics. What is settled here is cheap; the same trim after the edit costs renders.
Needs a workspace with an ingested project (`tools/`, `projects/<name>/source.mp4`); otherwise start with `video-edit`.

1. **Transcribe.** `tools/.venv/bin/python tools/transcribe.py projects/<name> --language nl --prompt "<names and jargon>"`
   (Windows: `tools/.venv/Scripts/python`). The first run downloads the speech model. On a slow machine use
   `--model small` and say that it hears less well. Read the transcript; fix misheard words in `transcript.json`
   (only `w`, never the times or the number of words).
2. **First cut.** `node tools/roughcut.mjs projects/<name>` cuts pauses over 0.6 s and filler sounds. A calm speaker
   needs more air: `--max-pause 0.9 --tail 0.35`. Rerunning needs `--force` and wipes trims; never do that after the
   user has trimmed.
3. **Take out what a script cannot hear.** Read `node tools/words.mjs projects/<name> --all`. In `cut.json` set
   `keep: false` with a `reason` on false starts, repeated sentences (keep the last complete take unless an earlier
   one is clearly better) and asides to the camera. To cut inside a segment, split it in two with new unique ids and
   the right `start`, `end`, `words` and `text`. Cut between words, not in them. Never cut something that changes what the
   speaker means; when in doubt keep it and mention it.
4. **Check.** `node tools/cut.mjs projects/<name>`, then `words.mjs` without `--all`: it must read as fluent speech.
   `cut.mjs` compares every cut with the sound itself and names edges that fall in a word; move those.
   Transcribers often leave filler sounds out, so tell the user to listen for them. Check lip sync on a few frames
   if picture and sound were recorded apart.
5. **Hand over.** Open the player and tell the user what to do: listen through, drag the yellow edges to give or take
   air, split at the playhead (S) or pull an edge to it (Q start, W end), press cut or keep per sentence, leave notes, approve. Say how long it was and is, and which takes you chose.
6. **Meanwhile** start on `video-storyboard`; it hangs on words, so trims do not break it.

Done when `node tools/approve.mjs projects/<name>` says `roughcut approved`.
