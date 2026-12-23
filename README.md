# reel-examples

Example videos made with [reel](https://github.com/vie-stack/reel) in the short-video formats
people share most: captions, countdowns, before/after, quotes, data stories, memes, maps, app
reveals, challenges, recipes, doodles and chats. Each folder is one project, listed in Reel Studio's **Gallery**
([vie-stack/reel-gallery](https://github.com/vie-stack/reel-gallery) links to it): open it there
and you get a copy to edit, in the online studio or in `reel studio`.

| Example | Format | What it shows |
| --- | --- | --- |
| [word-captions](word-captions/) | 9:16, 15 s | Bold word-by-word captions, the spoken word on a jumping box |
| [top-five](top-five/) | 9:16, 15 s | A top-5 countdown of numbered cards, from `data.json` |
| [before-after](before-after/) | 1:1, 10 s | A divider that sweeps between two pictures (`clip`) |
| [quote-card](quote-card/) | 1:1, 9 s | A quote in kinetic type, key words marked |
| [stats-story](stats-story/) | 9:16, 15 s | A count-up, a bar chart, a line chart and a result, sliding in |
| [pov-meme](pov-meme/) | 9:16, 11.7 s | A "POV:" text meme with hard cuts and snap zooms |
| [travel-route](travel-route/) | 16:9, 12 s | A route that draws itself across a map, stop by stop |
| [app-reveal](app-reveal/) | 16:9, 12 s | A phone mockup with callouts that point at what comes alive |
| [challenge-tracker](challenge-tracker/) | 9:16, 14 s | Day 1 to day 30: a counter, a filling grid, milestones |
| [recipe-steps](recipe-steps/) | 9:16, 15.5 s | Recipe steps, each with a drawing and a timer ring |
| [doodle](doodle/) | 16:9, 15 s | A hand-drawn explainer: a bulb, a checklist and a cup sketched stroke by stroke on squared paper |
| [infographic](infographic/) | 16:9, 15 s | A data infographic: a count-up, pictograms, a donut, bars and a step flow, from input props |
| [chat](chat/) | 9:16, 14 s | A text-message chat: typing dots, bubbles that pop in, "Seen" |

Every example is in English and Vietnamese (the `lang` input prop: Reel Studio's Inputs panel, or
`props` in `scene.ts`), and draws everything in code: no images, fonts or sounds to fetch. All
names, places, products and numbers in them are made up.

## Run one

```sh
cd word-captions
reel check scene.ts --sheet     # problems and the whole timeline in one image
reel studio scene.ts            # the editor
reel render scene.ts            # out/scene.mp4
```

A folder needs no `package.json`: the reel CLI resolves `@js-stack/reel` itself.

## Checks

Every pull request runs oxlint, TypeScript, `reel check` on every example in both languages (any
problem fails, even an info) and a render of each. To run them here, put a reel checkout (with
`pnpm install` done) in `.reel-cli` (a clone, or a link to one), then:

```sh
npm install
npm run lint
npm run typecheck
npm run check                   # reel check, English and Vietnamese
npm run render                  # the same, and out/<name>.mp4 for each
npm run thumbnails              # the gallery thumbnails: out/thumbnails/<name>.jpg and <name>/still.jpg
```

`REEL_BIN` runs another reel (`REEL_BIN="npx --yes @js-stack/reel"` once it is on npm) and
`REEL_CHROME` picks the browser.

## License

MIT-0 (MIT No Attribution; [LICENSE](LICENSE)): copy any example into your project, change it and
keep it closed, with no notice to keep. reel itself is under its own license; the videos you
render are yours.
