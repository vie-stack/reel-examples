# 30-day challenge tracker

![A frame of the video](still.jpg)

A day counter from day 1 to day 30 (slow, fast, slow), a grid of 30 squares that fills as it runs, a bar and a page count that follow, and a note at each milestone.

1080x1920 (9:16), 14 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the challenge and the milestone notes in `COPY`, `DAYS` and `PAGES`; the input props `lang`, `accent` and `empty`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
