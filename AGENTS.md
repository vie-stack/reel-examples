# AGENTS.md

Example videos made with reel (`@js-stack/reel`, https://github.com/vie-stack/reel), one project
per folder. Reel Studio's Gallery lists them through entries in vie-stack/reel-gallery, which
link to the folders here; this repository holds the code, the gallery only links.

## Layout

| Path | What |
| --- | --- |
| `<name>/scene.ts` | The composition (the entry the gallery and the studio look for, at the top of the folder) |
| `<name>/data.json` | Data the scene imports, when it has any |
| `<name>/README.md`, `<name>/still.jpg` | What it is and how to change it; a frame (made by `scripts/thumbnails.mjs`) |
| `scripts/check.mjs` | `reel check` on every example in each language (and `--render`): any problem fails |
| `scripts/thumbnails.mjs` | Gallery thumbnails (640x360): the frame in `FRAMES`, a tall or square video over a blurred copy |
| `.github/workflows/check.yml` | CI: lint, typecheck, check and render, with reel from its repository in `.reel-cli` |

## Rules

- Write compositions the way reel's skill says (`packages/reel/skills/reel/` in reel): every frame
  a function of `frame` only, `random(seed)` and never `Math.random()`, text inside the
  title-safe area, `lineHeight` in pixels. reel has no rotation: no design may need one.
- `reel check` passes with no problem at all, info included, in every language. Fix the scene, do
  not loosen the check.
- Each example has a `lang` input prop (`select(["en", "vi"])`) and its words in both languages;
  `scripts/check.mjs` checks the Vietnamese by copying the folder with `lang: "vi"`.
- Content is made up: no real brands, products, apps, people, places or platform names, and no
  media you did not make. Prefer drawing in code (nodes, `@js-stack/reel/svg`); an asset in
  `public/` needs its source and license in the example's README.
- A new example: a folder with `scene.ts` (first line `// SPDX-License-Identifier: MIT-0 ...`),
  a README in the shape of the others, a row in the README's table, a frame in `FRAMES` of
  `scripts/thumbnails.mjs`, then its entry in vie-stack/reel-gallery (`entries/vie-stack-<name>.json`
  and the thumbnail from `out/thumbnails/`).
- TypeScript runs as is (no build): erasable syntax only. `npm run lint` and `npm run typecheck`
  pass; types come from the reel checkout in `.reel-cli`.
- Never commit `out/`, renders, `node_modules` or `.reel/`.
