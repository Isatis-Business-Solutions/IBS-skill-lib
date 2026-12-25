---
name: video-render
description: Step 6 of the video-edit workflow — render the approved edit to its final file on the fastest route that really works on this computer, in 1080p or 4K, and check the result. Use for "eindrender", "exporteer de video", "render in 4K", "final render", "export", "rendering is slow", or when a video-edit project has everything approved.
---

# Final render

Needs `roughcut`, `storyboard`, `edit` and, if there are cues, `sound` approved, and no open notes.

1. **Measure, do not guess.** `node tools/final.mjs --probe` (add `--resolution 4k`) encodes a test clip with every encoder and shows
   which work here and how fast. A listed graphics-card encoder that fails usually needs a driver. On a laptop, ask
   to plug it in.
2. **Resolution.** Platform and source decide. 1080p is right for most social video. `--resolution 4k` renders graphics in real 4K from a
   1080p project, but scales the footage up and takes far longer; tell the user.
3. **Estimate.** Graphics take the most time, not the encoder. Multiply how long the beats took in the preview; for 4K at least
   by four. Say it before you start; run long renders in the background.
4. **Render.** `node tools/final.mjs projects/<name> [--resolution 4k] [--name <file>]`. It renders the beats in final quality, sets loudness to -14 LUFS
   and writes to `final/`, never over an older file. If it stops, run it again: finished beats are kept.
5. **Check** the file: length, size, and a few frames across it, especially around graphics. Report the path, resolution and duration.

Then offer `video-template` if the user liked the style.

**Variants.** Several hooks with one body: record the hooks one after another, finish the video with the first, then copy the
project without `build/`, keep the other hook in `cut.json`, and render. Unchanged beats still render once in the new
project.
