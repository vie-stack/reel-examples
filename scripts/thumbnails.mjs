// Makes each example's gallery thumbnail, out/thumbnails/<name>.jpg (and <name>/still.jpg, which
// its README shows): 640x360, the frame named in
// FRAMES drawn with reel. A wide video fills it; a tall or square one sits in the middle over a
// blurred, darker copy of itself, so nothing is cropped. Pass folder names to make only those.
//
// Environment: REEL_BIN and REEL_CHROME, as for check.mjs.
import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const [cmd, ...pre] = (process.env.REEL_BIN ?? `node ${join(ROOT, ".reel-cli/packages/reel/bin/reel.js")}`).split(" ");
// The frame each thumbnail shows.
const FRAMES = {
  "app-reveal": 330,
  "before-after": 190,
  "challenge-tracker": 220,
  "chat": 300,
  "doodle": 440,
  "infographic": 440,
  "pov-meme": 260,
  "quote-card": 150,
  "recipe-steps": 270,
  "stats-story": 200,
  "top-five": 400,
  "travel-route": 330,
  "word-captions": 160,
};

function reel(dir, ...rest) {
  const out = execFileSync(cmd, [...pre, ...rest, "--no-daemon", "--json"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 300_000 });
  const result = JSON.parse(out.trim().split("\n").at(-1));
  if (!result.ok) throw new Error(`${result.error?.code}: ${result.error?.message}`);
  return result;
}

const SCENE = `import { defineComposition } from "@js-stack/reel";
export default defineComposition({
  width: 640, height: 360, fps: 30, durationInFrames: 1, background: "#000000",
  async setup(stage) {
    const size = await stage.image("/frame.png");
    const k = Math.min(640 / size.width, 360 / size.height);
    const w = Math.round(size.width * k);
    const h = Math.round(size.height * k);
    if (w < 640) {
      stage.node({ name: "backdrop", w: 640, h: 360, src: await stage.blur("/frame.png", 40), fit: "cover" });
      stage.node({ name: "shade", w: 640, h: 360, color: "#00000080" });
    }
    stage.node({ name: "frame", x: (640 - w) / 2, y: (360 - h) / 2, w, h, src: "/frame.png", fit: "contain" });
    return () => {};
  },
});
`;

const only = process.argv.slice(2);
mkdirSync(join(ROOT, "out/thumbnails"), { recursive: true });
for (const [name, frame] of Object.entries(FRAMES)) {
  if (only.length && !only.includes(name)) continue;
  const work = mkdtempSync(join(tmpdir(), `reel-thumb-${name}-`));
  try {
    const dir = join(work, "project");
    cpSync(join(ROOT, name), dir, { recursive: true, filter: (src) => !/[/\\](?:out|\.reel)$/.test(src) });
    reel(dir, "still", "scene.ts", "--frame", String(frame), "-o", join(work, "thumb/public/frame.png"));
    writeFileSync(join(work, "thumb/scene.ts"), SCENE);
    const out = join(ROOT, "out/thumbnails", `${name}.jpg`);
    reel(join(work, "thumb"), "still", "scene.ts", "--frame", "0", "--quality", "high", "-o", out);
    copyFileSync(out, join(ROOT, name, "still.jpg"));
    console.log(`ok   ${name}: out/thumbnails/${name}.jpg (frame ${frame})`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
