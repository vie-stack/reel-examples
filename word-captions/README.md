# Word-by-word captions

![A frame of the video](still.jpg)

Talking-head captions: bold words in groups of up to three, the word being said on a colored box that jumps from word to word, a progress bar on top. The speaker is a drawn silhouette: put your own clip or photo behind the captions (`@js-stack/reel/video`, or a node with `src`).

1080x1920 (9:16), 15 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the script and the tag in `COPY`; the input props `lang`, `accent` (the box) and `backdrop`. Each word gets the same share of the time; a group ends at a comma or a full stop.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
