# Workspace

```text
<workspace>/
  raw/          recordings, untouched
  references/   videos and images the user likes
  b-roll/       extra footage to cut in
  sounds/       sound effects and music; library.json = kept or dropped
  templates/    one folder per editing style
  final/        finished videos
  tools/        the scripts (from this skill; run init.mjs again to update)
  projects/<name>/
    brief.md            who, what, where, vibe
    project.json        size, fps, source files            (ingest)
    source.mp4          one steady file from raw/          (ingest)
    transcript.json     every word with its time           (transcribe)
    cut.json            segments kept or cut               (roughcut, then user and Claude)
    beats.json          the storyboard: beats on words     (Claude)
    storyboard/         boards (html) and stills (png)
    shared/             style.css, fonts, logos used by all beats
    beats/<id>/         index.html and media of one graphic beat
    sound.json          sound cues and music               (Claude)
    notes.json          the user's notes                   (player)
    approvals.json      what was approved, tied to the content
    build/              generated; safe to delete, costs a new render
```

Paths in the JSON files are relative to the workspace. Everything in time hangs on **words**: beats point at word
numbers, animations and sounds at a spoken word. The tools work out the seconds from the current cut, so a trim
moves everything along.

| Command (`node tools/…`) | Does |
|---|---|
| `doctor.mjs` | checks the installed tools |
| `ingest.mjs <p> raw/a.mp4 [raw/b.mp4] [--audio mic.wav] [--size WxH] [--fps n] [--fit crop\|pad]` | joins and evens out the recording |
| `tools/transcribe.py <p>` (with Python, see `video-rough-cut`) | transcript with word times |
| `roughcut.mjs <p>` · `cut.mjs <p>` | first cut · apply the cut |
| `words.mjs <p> [--all]` | transcript with word numbers |
| `beats.mjs <p>` · `stills.mjs <p> [beat]` | check the storyboard · make its stills |
| `render-beats.mjs <p>` · `frames.mjs <p> [beat]` | render what changed · contact sheets |
| `mix.mjs <p>` | put the sounds under the preview |
| `player.mjs <p>` · `approve.mjs <p> [stage]` | the player · status and approvals |
| `final.mjs <p> [--resolution 1080p\|4k]` · `final.mjs --probe` | final render · test encoders |
