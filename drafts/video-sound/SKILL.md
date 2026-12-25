---
name: video-sound
description: Step 5 of the video-edit workflow — add sound effects and music to an approved edit, from a small library the user has listened to and approved, tied to beats and spoken words, and reviewed in the browser player. Use for "sound design", "geluidseffecten", "muziek eronder", "geluid bij de video", "add sound effects", "curate sounds", or when a video-edit project has an approved edit without sound.
---

# Sound

Needs `edit approved`. Self-made synthetic effects sound cheap: use real recordings from a library.

1. **Library.** Sounds live in `sounds/`. If it is empty, ask the user for a library, or propose one and check its
   licence for their use before downloading (commercial use, credit). Note the source and licence in `sounds/SOURCES.md`.
2. **Let the user choose, once.** A large library gives random sounds. In the player's Sound tab, under Sound library,
   the user listens and presses keep or drop; 10 to 15 kept sounds are enough. Preselect about 30 when there are
   hundreds, spread over: click, pop, whoosh, thud, riser, chime. Use only sounds with `keep: true` in `sounds/library.json`.
3. **Write `projects/<name>/sound.json`:**
   ```json
   {"cues": [{"id": "c1", "beat": "problem", "word": "mail", "offset": 0, "file": "sounds/pop.wav", "gain": -14, "why": "file slides in"}],
    "music": {"file": "sounds/music/calm.mp3", "gain": -26}}
   ```
   `word`, `nth` (which time it is said), `offset` in seconds and `music` are optional; without `word` the cue is at the start of
   the beat. `gain` in dB.
   - A sound belongs to something the viewer sees happen. Same kind of event, same sound.
   - Fewer than you think: not every movement, never two at once, at most about 8 per 30 seconds.
   - The voice always wins: effects around -14 dB, music around -26 dB.
4. **Mix.** `node tools/mix.mjs projects/<name>` puts it in the preview. You cannot hear it; say so, and let the user judge in the Sound
   tab: play, switch cues off, leave notes. After every change mix again before asking for approval.

No sound wanted: skip this step. Done when `approve.mjs` says `sound approved`. Next: `video-render`.
