---
name: video-template
description: Save the style of a finished video-edit project as a template, use a template for the next video, or improve it with what was learned. Use for "maak hier een template van", "zelfde stijl als vorige keer", "update de template", "save this style", "use template one", "same style as last time".
---

# Templates

A template makes the next video start where the last one ended. It holds style and lessons, never content.

```text
templates/<name>/
  STYLE.md     how it looks, moves, sounds and is paced; what the user does not want
  shared/      style.css, fonts, logos
  beats/       one example per layout that worked, with neutral text
  still-*.png  two or three stills that show the style
```

**Save.** After an approved video: copy `shared/`, choose the layouts that were approved with few notes, replace names, numbers and client
content with neutral text, and leave out `footage.mp4`, `beat.js`, `gsap.min.js` and `shared/` inside the beats. Write `STYLE.md` from what was approved
and from the notes: every note that would apply to a next video becomes a rule. Also record the settings that worked: pause
length, sounds and their gain. Show the user the result and ask what is missing.

**Use.** Copy `shared/` to the new project before the storyboard, and choose layouts from `beats/` per beat. Follow the content: a
template gives the form, not the order of beats.

**Improve.** After each video with the template, compare its notes with `STYLE.md`. Propose the changes, and apply them when the user
agrees. A different look is a new template, not an exception in this one.
