# Stats story

![A frame of the video](still.jpg)

A data story in four beats that slide in over each other: a number that counts up, a bar chart, a line chart, and one big result (`@js-stack/reel/charts`, `@js-stack/reel/transitions`). The numbers are made up.

1080x1920 (9:16), 15 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the numbers and words in `data.json`; the input props `lang`, `accent` and `panel`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
