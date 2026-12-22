# Before / after reveal

![A frame of the video](still.jpg)

One room drawn twice (SVG markup in the scene) and a divider that sweeps across, comes back to the middle, sways, and leaves the "after" picture alone. The "after" side is a node with `clip: true` whose left edge is the divider.

1080x1080 (1:1), 10 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the input props `lang` and `handle` (the divider's color); put two photos of your own in `public/` and give the two nodes `src: "/before.jpg"` and `src: "/after.jpg"` in place of `room()`.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
