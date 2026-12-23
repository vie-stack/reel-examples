# Infographic

![A frame of the video](still.jpg)

"Coffee in numbers": a data infographic on one grid of five cards that build one after the other. A
yearly total counts up with an eased finish, ten people appear and are marked one by one (7 in 10),
a donut fills slice by slice with its key, bars grow by age group with their values counting, and
four steps pop in joined by lines that draw themselves; then the takeaway and the source. The
people are one flat path each and the donut's slices are ring segments (`@js-stack/reel/svg`:
`path`, `arcPath`, `line` with `progress`), so nothing needs a rotation. The data is made up.

1920x1080 (16:9), 15 s, 30 fps, English and Vietnamese (the `lang` input prop), each with its own
number format (1,284,500 and 41.5% in English; 1.284.500 and 41,5% in Vietnamese). No asset files:
everything is drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: every number and label is an input prop (the Inputs panel, or `props` in `scene.ts`):

- `cups` (the count-up) and `unit`; `daily`, how many of the ten people are marked;
- `mix1` to `mix4`, the donut's shares in percent, and `mixName1` to `mixName4` (each slice is its
  value over the sum of the four, so values that add up to 100 are drawn exactly as written);
- `age1` to `age4`, cups a day per age group (the longest bar is the largest value), and
  `ageName1` to `ageName4`;
- `step1` to `step4`, `title`, `takeaway` and `source`; `lang` and `accent`.

A label left empty keeps the language's word (`COPY` in `scene.ts`). A number is written with as many
decimals as you give it (at most two); a longer label or number is drawn smaller to fit its card.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
