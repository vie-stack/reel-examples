# Recipe steps with timers

![A frame of the video](still.jpg)

A recipe in steps: the dish and its ingredients, then one card per step with a drawing of it, a timer ring that counts the step's time down (sped up), and dots for the steps done.

1080x1920 (9:16), 15.5 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the recipe in `COPY` (each step's text and its time in seconds; `\n` breaks a line where it reads best), the drawings in `ARTS`; the input props `lang` and `accent`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
