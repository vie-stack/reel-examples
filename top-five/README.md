# Top 5 countdown

![A frame of the video](still.jpg)

A countdown list: five numbered cards filled in from #5 at the bottom up to #1 at the top, the newest one lit in the accent color, then a question to end on.

1080x1920 (9:16), 15 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the list in `data.json` (English and Vietnamese); the input props `lang`, `accent` and `card`. Long titles shrink to fit their card.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
