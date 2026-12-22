# Quote card in kinetic type

![A frame of the video](still.jpg)

A quote that lands word by word, each line at its own size, the key words larger, in the accent color and underlined by a marker stroke, then its source and a slow push-in.

1080x1080 (1:1), 9 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the lines and their sizes in `COPY` (`*word*` marks a word for the accent); the input props `lang`, `paper`, `ink` and `accent`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
