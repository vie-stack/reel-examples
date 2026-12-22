# Doodle explainer

![A frame of the video](still.jpg)

An idea, a plan and the result told in doodles on squared paper: a light bulb, a checklist whose boxes get ticked, and a cup with a star, joined by hand-drawn arrows. Each drawing appears stroke by stroke as if by a marker, its glow hatched in after the outline; the words are written in from left to right, then underlined or circled in the accent color. The lines are a little wobbly, with uneven ends, and they "boil" (move a pixel, three drawings in turn) so the sketch looks alive (`@js-stack/reel/svg`: `path` with `progress`).

1920x1080 (16:9), 15 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the words in `COPY`, or type them in the Inputs panel (`title`, `idea`, `plan`, `done`, `step1` to `step3`, `tagline`; an empty field keeps the language's word, and longer words make the drawing speed up to fit); the input props `lang` and `accent`; the drawings' points in `setup` (each `stroke` is one pen line through its points), the pen's speed in `SPEED` and the boil in `BOIL`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
