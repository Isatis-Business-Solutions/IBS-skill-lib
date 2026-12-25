---
name: video-edit
description: Edit raw talking footage into a finished video with Claude, step by step — set up the workspace, rough cut, storyboard, edit per beat, sound design, final render — with a player in the browser where the user trims, leaves notes and approves. Start here whenever the user has raw footage and wants an edited video, or wants to set up, resume or check such a project — "video bewerken", "video editen", "monteer deze opname", "ruwe beelden", "edit this footage", "video workspace", "where were we with the video". Routes to the step skills video-rough-cut, video-storyboard, video-beats, video-sound, video-render and video-template. Not for generating footage with an AI video model.
---

# Video edit

Six steps with an approval between them. Each creative choice is made at the cheapest moment: timing before
graphics exist, the look on stills before frames are rendered, a change in one beat without touching the rest.
**Never go from raw footage to a finished video in one go**, even when asked for speed; offer to combine
approvals instead.

| Step | Skill | The user approves |
|---|---|---|
| 1. Set up | this skill | the brief |
| 2. Rough cut | `video-rough-cut` | the timing |
| 3. Storyboard, alongside step 2 | `video-storyboard` | the look, beat by beat |
| 4. Edit and notes | `video-beats` | the picture |
| 5. Sound | `video-sound` | the sound |
| 6. Final render | `video-render` | – |
| After | `video-template` | the style, for next time |

If a step skill is not installed, use the matching section in `references/without-step-skills.md`.

## Set up

1. **Workspace.** One folder for all videos. If there is none, create it with this skill's script:
   `node <this skill>/tools/init.mjs <folder>`. It makes `raw/`, `references/`, `b-roll/`, `sounds/`, `templates/`,
   `projects/`, `final/` and `tools/`. All further commands run from the workspace. Layout and files:
   `references/workspace.md`.
2. **Tools.** `node tools/doctor.mjs` checks Node, FFmpeg, faster-whisper, HyperFrames, GSAP and Playwright, and
   prints the install command for what is missing. Show the user what you will install, then install it.
3. **Footage.** Ask the user to put recordings in `raw/` and examples they like in `references/` (or give links).
   One project folder per video: `projects/<name>`.
4. **Brief.** Settle: who watches and what they must remember, platform and aspect, target length, the vibe (a
   reference or a template), names and jargon that are spoken. Decide what you can from the footage; ask at
   most three questions. Write it to `projects/<name>/brief.md`. Look at references yourself (frames with
   FFmpeg) and write down what you see: pace, layout, type, colour, movement.
5. **Ingest.** `node tools/ingest.mjs projects/<name> raw/<file>` (`--size 1080x1920` for vertical). A separate
   microphone: `--audio raw/<mic>.wav`; it is synced by matching the sound. A clap at the start makes that certain.

Then do step 2, and start step 3 while the user reviews the rough cut.

## Resume

`node tools/approve.mjs projects/<name>` shows what is approved, what changed since, and the open notes. Read
`brief.md`, continue at the first step that is not approved.

## The player

`node tools/player.mjs projects/<name>` (in the background) serves `http://localhost:4600`: tabs for rough cut,
storyboard, edit and sound. Open it in the browser pane, or give the user the link. After you change something, say
so and ask them to press Refresh. In a cloud session the user cannot reach this address: send the preview MP4 and
the stills instead, and take notes and approvals in chat.

## Rules for every step

- **Approval is the user's.** Run `approve.mjs <project> <stage>` only when the user approved that stage in their
  own words. A later change makes an approval stale; ask again.
- **Notes:** `projects/<name>/notes.json`. Start on them when the user says so. Handle every open note of the
  stage, then set `done: true` and a one-line `reply`. A note you cannot follow stays open; say why.
- **IBS videos:** load `ibs-huisstijl` for colours, font and logo and `ibs-schrijfstijl` for text on screen.
  Without them, ask for the brand's colours and font.
- Footage is private: it stays in the workspace and is never committed or uploaded without a clear yes.
