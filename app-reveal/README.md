# App feature reveal

![A frame of the video](still.jpg)

A phone rises in with a made-up to-do app on its screen, then three callouts come in one by one, each with a line drawn to the part of the screen it is about while that part comes to life: the progress ring fills, tasks tick off, the button pulses. All boxes and shapes, no images.

1920x1080 (16:9), 12 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the words in `COPY`; the input props `lang` and `accent`. To show screenshots of your own app, give `screen` a `src` and drop the drawn screen's nodes.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
