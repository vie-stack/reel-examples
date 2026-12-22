# POV text meme

![A frame of the video](still.jpg)

A "POV:" setup line that pops in and moves to the top, then hard cuts through the night, each landing with a snap zoom; the last one shakes (seeded with `random`, so every frame is the same on every render).

1080x1920 (9:16), 11.7 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: every beat in `COPY`: its big line, its small line, its length in frames and its colors; the input prop `lang`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
