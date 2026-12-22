# Travel route map

![A frame of the video](still.jpg)

A route on a map of made-up islands: the line draws itself from stop to stop, a dot travels on it, and each stop pops in with its name and day (`@js-stack/reel/svg`: `path` with `progress`, `circle`).

1920x1080 (16:9), 12 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the stops in `STOPS` (place, day, label above or below; the names are invented), the islands in `MAP`; the input props `lang` and `route`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
