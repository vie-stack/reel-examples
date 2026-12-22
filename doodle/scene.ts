// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A doodle explainer on squared paper: an idea, a plan and the result, each sketched stroke by
// stroke as if by a marker, joined by hand-drawn arrows. Every stroke is a wobbly path from
// `@js-stack/reel/svg` whose `progress` draws it along its length; the words are written in from
// left to right, then underlined or circled; the lines "boil" (move a pixel, three drawings in
// turn) so the sketch looks alive. The words are in COPY (English or Vietnamese, the `lang` prop),
// and each one can be typed over in the Inputs panel (an empty field keeps the language's word).
//   reel check scene.ts --sheet · reel still scene.ts --frame 330 · reel render scene.ts
import { defineComposition, Easing, interpolate, random } from "@js-stack/reel";
import type { Node, Stage } from "@js-stack/reel";
import { color, select, text } from "@js-stack/reel/schema";
import { path, svg } from "@js-stack/reel/svg";

const W = 1920;
const H = 1080;
const FPS = 30;
const LENGTH = 15 * FPS;
const PAPER = "#f7f2e6";
const INK = "#2a2622";
const MARKER = 7;
// The pen's speed in pixels a frame, and how often the lines boil (frames per drawing).
const SPEED = 50;
const BOIL = 4;
const COPY = {
  en: {
    title: "From idea to done",
    idea: "An idea",
    plan: "A plan",
    done: "Done!",
    steps: ["Sketch it", "Ask a friend", "Try it out"],
    tagline: "Start small. Keep going.",
  },
  vi: {
    title: "Từ ý tưởng đến hoàn thành",
    idea: "Một ý tưởng",
    plan: "Kế hoạch",
    done: "Xong!",
    steps: ["Phác thảo", "Hỏi bạn bè", "Làm thử"],
    tagline: "Bắt đầu nhỏ. Cứ thế tiến lên.",
  },
};
// Where the three drawings stand: their middles.
const IDEA_X = 360;
const PLAN_X = 960;
const DONE_X = 1560;
const LABEL_Y = 700;

type Point = { x: number; y: number };

/** A smooth curve through points (Catmull-Rom as cubic Béziers), for an SVG path. */
function curve(points: readonly Point[]): string {
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = `M${r(points[0]!.x)} ${r(points[0]!.y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;
    d += `C${r(p1.x + (p2.x - p0.x) / 6)} ${r(p1.y + (p2.y - p0.y) / 6)} ${r(p2.x - (p3.x - p1.x) / 6)} ${r(p2.y - (p3.y - p1.y) / 6)} ${r(p2.x)} ${r(p2.y)}`;
  }
  return d;
}

/** The points of a polyline every `step` pixels or so (its corners kept), and its length. */
function resample(points: readonly Point[], step: number): { points: Point[]; length: number } {
  const out: Point[] = [points[0]!];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    length += d;
    const n = Math.max(1, Math.round(d / step));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return { points: out, length };
}

/**
 * A hand-drawn version of a polyline: points moved a little across the line (the same for every
 * drawing of the stroke, so its shape stays), plus a pixel more for each boil drawing, and ends
 * that start a bit early and run a bit long, as a pen does.
 */
function wobble(points: readonly Point[], seed: string, variant: number): Point[] {
  const { points: pts } = resample(points, 26);
  const n = pts.length;
  const moved = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n - 1, i + 1)]!;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const off = (random(`${seed}:${i}`) * 2 - 1) * 2.1 + (random(`${seed}:${i}:${variant}`) * 2 - 1) * 1.1;
    return { x: p.x + nx * off, y: p.y + ny * off };
  });
  // Uneven ends: the first and last points pushed along the line by a few pixels.
  const end = (p: Point, q: Point, k: number) => {
    const len = Math.hypot(p.x - q.x, p.y - q.y) || 1;
    return { x: p.x + ((p.x - q.x) / len) * k, y: p.y + ((p.y - q.y) / len) * k };
  };
  if (n > 1) {
    moved[0] = end(moved[0]!, moved[1]!, random(`${seed}:start`) * 6 - 1);
    moved[n - 1] = end(moved[n - 1]!, moved[n - 2]!, random(`${seed}:end`) * 8);
  }
  return moved;
}

/** Points on an ellipse from turn `from` to turn `to` (0 at the top, clockwise). */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 40): Point[] {
  const out: Point[] = [];
  for (let k = 0; k <= steps; k++) {
    const t = (from + ((to - from) * k) / steps) * 2 * Math.PI;
    out.push({ x: cx + rx * Math.sin(t), y: cy - ry * Math.cos(t) });
  }
  return out;
}

/**
 * Hatching inside a convex outline: lines at 45 degrees `gap` apart, joined end to end into one
 * zigzag, so one pen stroke fills the shape as a hand would.
 */
function hatch(outline: readonly Point[], gap: number, inset: number): Point[] {
  // In coordinates turned by 45 degrees: u across the lines, v along them.
  const toUV = (p: Point) => ({ u: (p.x + p.y) / Math.SQRT2, v: (p.x - p.y) / Math.SQRT2 });
  const toXY = (u: number, v: number) => ({ x: (u + v) / Math.SQRT2, y: (u - v) / Math.SQRT2 });
  const uv = outline.map(toUV);
  const us = uv.map((p) => p.u);
  const out: Point[] = [];
  let flip = false;
  for (let u = Math.min(...us) + gap / 2; u < Math.max(...us); u += gap) {
    const hits: number[] = [];
    for (let i = 0; i < uv.length; i++) {
      const a = uv[i]!;
      const b = uv[(i + 1) % uv.length]!;
      if ((a.u <= u && b.u > u) || (b.u <= u && a.u > u)) hits.push(a.v + ((u - a.u) / (b.u - a.u)) * (b.v - a.v));
    }
    if (hits.length < 2) continue;
    const lo = Math.min(...hits) + inset;
    const hi = Math.max(...hits) - inset;
    if (hi <= lo) continue;
    out.push(...(flip ? [toXY(u, hi), toXY(u, lo)] : [toXY(u, lo), toXY(u, hi)]));
    flip = !flip;
  }
  return out;
}

interface Stroke {
  /** Draws the stroke's share `p` (0 to 1) in its boil drawing for `frame`. */
  pose(p: number, frame: number): void;
  length: number;
}

/** One pen stroke along `points`: three wobbly drawings of it in a box that holds them all. */
function stroke(stage: Stage, name: string, points: readonly Point[], ink: string, width = MARKER, alpha = 1): Stroke {
  const variants = [0, 1, 2].map((v) => wobble(points, name, v));
  const all = variants.flat();
  const pad = width + 4;
  const x = Math.floor(Math.min(...all.map((p) => p.x)) - pad);
  const y = Math.floor(Math.min(...all.map((p) => p.y)) - pad);
  const w = Math.ceil(Math.max(...all.map((p) => p.x)) + pad) - x;
  const h = Math.ceil(Math.max(...all.map((p) => p.y)) + pad) - y;
  const ds = variants.map((pts) => curve(pts.map((p) => ({ x: p.x - x, y: p.y - y }))));
  const shape = path(stage, { name, x, y, w, h, d: ds[0]!, stroke: ink, strokeWidth: width, lineCap: "round", lineJoin: "round", progress: 0, alpha });
  return {
    length: resample(points, 1000).length,
    pose(p, frame) {
      shape.progress = p;
      shape.node.hidden = p <= 0;
      shape.d = ds[Math.floor(frame / BOIL) % 3]!;
    },
  };
}

/** A word written in from left to right: a text node inside a box that clips it and grows. */
function handwriting(stage: Stage, name: string, words: string, x: number, y: number, fontSize: number, ink: string, fontWeight = 800) {
  const size = stage.measure(words, { fontSize, fontWeight });
  const lineHeight = Math.round(fontSize * 1.3);
  const box: Node = stage.node({ name: `${name} pen`, x: Math.round(x), y, w: 0, h: lineHeight + 16, clip: true });
  const node = stage.node({ name, x: 0, y: 8, text: words, fontSize, fontWeight, lineHeight, color: ink }, box);
  const width = Math.ceil(size.width) + 8;
  return {
    node,
    x: Math.round(x),
    y,
    width,
    height: lineHeight,
    pose(p: number) {
      box.w = Math.round(width * p);
      box.hidden = p <= 0;
    },
  };
}

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: PAPER,
  content: "detail",
  props: { lang: "en", accent: "#e8590c", title: "", idea: "", plan: "", done: "", step1: "", step2: "", step3: "", tagline: "" },
  schema: {
    lang: select(["en", "vi"], { label: "Language" }),
    accent: color({ label: "Accent" }),
    title: text({ label: "Title (empty: the language's)" }),
    idea: text({ label: "Step 1" }),
    plan: text({ label: "Step 2" }),
    done: text({ label: "Step 3" }),
    step1: text({ label: "Plan item 1" }),
    step2: text({ label: "Plan item 2" }),
    step3: text({ label: "Plan item 3" }),
    tagline: text({ label: "Last line" }),
  },
  async setup(stage, props) {
    const lang = COPY[props.lang === "vi" ? "vi" : "en"];
    const word = (typed: unknown, fallback: string) => (typeof typed === "string" && typed.trim() ? typed.trim() : fallback);
    const copy = {
      title: word(props.title, lang.title),
      idea: word(props.idea, lang.idea),
      plan: word(props.plan, lang.plan),
      done: word(props.done, lang.done),
      steps: [word(props.step1, lang.steps[0]!), word(props.step2, lang.steps[1]!), word(props.step3, lang.steps[2]!)],
      tagline: word(props.tagline, lang.tagline),
    };
    const accent = String(props.accent);

    // Squared paper: faint lines every 48 px and a margin line, drawn once.
    const lines: string[] = [];
    for (let x = 48; x < W; x += 48) lines.push(`M${x} 0V${H}`);
    for (let y = 36; y < H; y += 48) lines.push(`M0 ${y}H${W}`);
    await svg(
      stage,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path d="${lines.join("")}" stroke="#e8dcc2" stroke-width="2" fill="none"/></svg>`,
      { name: "paper", w: W, h: H },
    );

    // The plan: each item starts at the cursor, takes its time at the pen's speed and adds a pause.
    let at = 4;
    const plan: { start: number; end: number; pose: (p: number, frame: number) => void }[] = [];
    const draw = (s: { pose: (p: number, frame: number) => void }, frames: number, pause = 2) => {
      plan.push({ start: at, end: at + frames, pose: s.pose });
      at += frames + pause;
    };
    // A stroke takes its length at the pen's speed (`frames` sets it: a hatching goes faster).
    const pen = (s: Stroke, pause = 2, frames = Math.max(4, Math.min(28, Math.round(s.length / SPEED)))) => draw(s, frames, pause);
    const write = (h: ReturnType<typeof handwriting>, pause = 4) => draw({ pose: (p) => h.pose(p) }, Math.max(8, Math.min(24, Math.round(h.width / 40))), pause);

    // Title, then its underline.
    let titleSize = 76;
    while (stage.measure(copy.title, { fontSize: titleSize, fontWeight: 800 }).width > 1500 && titleSize > 48) titleSize -= 2;
    const titleW = stage.measure(copy.title, { fontSize: titleSize, fontWeight: 800 }).width;
    const title = handwriting(stage, "title", copy.title, (W - titleW) / 2, 70, titleSize, INK);
    write(title, 2);
    const ux = title.x;
    const uy = title.y + 8 + title.height + 6;
    pen(stroke(stage, "title underline", [{ x: ux - 10, y: uy + 4 }, { x: ux + titleW * 0.5, y: uy }, { x: ux + titleW + 14, y: uy + 3 }], accent, 9), 6);

    // 1. The idea: a light bulb, its glow hatched in, its rays.
    const bulbY = 420;
    const R = 118;
    const neck = 48;
    const side = Math.asin(neck / R) / (2 * Math.PI);
    const glass = [{ x: IDEA_X - neck, y: 590 }, ...arc(IDEA_X, bulbY, R, R, 0.5 + side, 1.5 - side, 48), { x: IDEA_X + neck, y: 590 }];
    const glow = stroke(stage, "bulb glow", hatch(arc(IDEA_X, bulbY, R, R, 0, 1, 36), 22, 16), accent, 6, 0.55);
    const bulb = stroke(stage, "bulb", glass, INK);
    const filament = stroke(
      stage,
      "filament",
      [{ x: IDEA_X - 22, y: 585 }, { x: IDEA_X - 22, y: 470 }, { x: IDEA_X - 11, y: 445 }, { x: IDEA_X, y: 470 }, { x: IDEA_X + 11, y: 445 }, { x: IDEA_X + 22, y: 470 }, { x: IDEA_X + 22, y: 585 }],
      INK,
      5,
    );
    const base = [0, 1, 2].map((k) =>
      stroke(stage, `bulb base ${k + 1}`, [{ x: IDEA_X - neck + 4 + k * 8, y: 604 + k * 20 }, { x: IDEA_X + neck - 4 - k * 8, y: 606 + k * 20 }], INK),
    );
    const rays = [-0.17, -0.09, 0, 0.09, 0.17].map((turn, k) => {
      const a = turn * 2 * Math.PI;
      const from = R + 26;
      const to = R + (k === 2 ? 70 : 58);
      return stroke(stage, `ray ${k + 1}`, [{ x: IDEA_X + from * Math.sin(a), y: bulbY - from * Math.cos(a) }, { x: IDEA_X + to * Math.sin(a), y: bulbY - to * Math.cos(a) }], INK);
    });
    pen(bulb);
    pen(filament);
    for (const b of base) pen(b, -1);
    pen(glow, 4, 18);
    for (const r of rays) pen(r, -2);
    at += 4;
    const ideaW = stage.measure(copy.idea, { fontSize: 60, fontWeight: 800 }).width;
    write(handwriting(stage, "idea", copy.idea, IDEA_X - ideaW / 2, LABEL_Y, 60, INK), 8);

    // An arrow: a bowed line and its two head strokes, at the line's last direction.
    const arrow = (name: string, x0: number, x1: number) => {
      const y = 430;
      const pts = Array.from({ length: 13 }, (_, k) => ({ x: x0 + ((x1 - x0) * k) / 12, y: y - 44 * Math.sin((Math.PI * k) / 12) }));
      const end = pts[pts.length - 1]!;
      const prev = pts[pts.length - 4]!;
      const a = Math.atan2(end.y - prev.y, end.x - prev.x);
      const head = (turn: number) => [{ x: end.x - 30 * Math.cos(a + turn), y: end.y - 30 * Math.sin(a + turn) }, end];
      pen(stroke(stage, `${name} line`, pts, INK), 0);
      pen(stroke(stage, `${name} head 1`, head(0.6), INK), -1);
      pen(stroke(stage, `${name} head 2`, head(-0.6), INK), 6);
    };
    arrow("arrow 1", 530, 730);

    // 2. The plan: a sheet with three items, each box ticked in turn.
    const sheet = { x: PLAN_X - 200, y: 262, w: 400, h: 400 };
    pen(
      stroke(
        stage,
        "sheet",
        [
          { x: sheet.x + 6, y: sheet.y },
          { x: sheet.x + sheet.w, y: sheet.y + 4 },
          { x: sheet.x + sheet.w - 4, y: sheet.y + sheet.h },
          { x: sheet.x, y: sheet.y + sheet.h - 3 },
          { x: sheet.x + 2, y: sheet.y + 16 },
        ],
        INK,
      ),
    );
    pen(stroke(stage, "sheet clip", [{ x: PLAN_X - 60, y: sheet.y + 18 }, { x: PLAN_X - 60, y: sheet.y - 18 }, { x: PLAN_X + 60, y: sheet.y - 18 }, { x: PLAN_X + 60, y: sheet.y + 18 }], INK), 6);
    const rows = copy.steps.map((item, k) => {
      const y = sheet.y + 80 + k * 105;
      const bx = sheet.x + 36;
      const box = stroke(stage, `box ${k + 1}`, [{ x: bx, y }, { x: bx + 46, y: y + 1 }, { x: bx + 45, y: y + 46 }, { x: bx + 1, y: y + 45 }, { x: bx + 1, y: y - 3 }], INK, 6);
      let size = 44;
      while (stage.measure(item, { fontSize: size, fontWeight: 700 }).width > sheet.w - 128 && size > 28) size -= 2;
      const label = handwriting(stage, `plan item ${k + 1}`, item, bx + 74, y + 23 - 8 - Math.round(size * 0.65), size, INK, 700);
      const tick = stroke(stage, `tick ${k + 1}`, [{ x: bx + 6, y: y + 22 }, { x: bx + 20, y: y + 40 }, { x: bx + 58, y: y - 14 }], accent, 8);
      return { box, label, tick };
    });
    for (const r of rows) {
      pen(r.box, 1);
      write(r.label, 2);
    }
    at += 2;
    for (const r of rows) pen(r.tick, 2);
    const planW = stage.measure(copy.plan, { fontSize: 60, fontWeight: 800 }).width;
    write(handwriting(stage, "plan", copy.plan, PLAN_X - planW / 2, LABEL_Y, 60, INK), 8);

    arrow("arrow 2", 1190, 1390);

    // 3. Done: a cup with handles on a stem and a base, hatched, with a star and sparkles.
    const cup = [
      { x: DONE_X - 92, y: 280 },
      { x: DONE_X + 92, y: 282 },
      { x: DONE_X + 86, y: 360 },
      { x: DONE_X + 62, y: 420 },
      { x: DONE_X + 26, y: 452 },
      { x: DONE_X, y: 458 },
      { x: DONE_X - 26, y: 452 },
      { x: DONE_X - 62, y: 420 },
      { x: DONE_X - 86, y: 360 },
      { x: DONE_X - 92, y: 276 },
    ];
    const cupFill = stroke(stage, "cup fill", hatch(cup, 22, 14), accent, 6, 0.55);
    const cupLine = stroke(stage, "cup", cup, INK);
    const handle = (s: number) =>
      stroke(stage, `handle ${s < 0 ? "left" : "right"}`, [{ x: DONE_X + s * 90, y: 304 }, ...arc(DONE_X + s * 104, 344, 40, 42, s < 0 ? 0.95 : 0.05, s < 0 ? 0.55 : 0.45, 14), { x: DONE_X + s * 70, y: 404 }], INK);
    const stem = stroke(stage, "stem", [{ x: DONE_X - 14, y: 460 }, { x: DONE_X - 14, y: 530 }, { x: DONE_X + 14, y: 530 }, { x: DONE_X + 14, y: 460 }], INK);
    const foot = stroke(stage, "foot", [{ x: DONE_X - 72, y: 532 }, { x: DONE_X + 74, y: 530 }, { x: DONE_X + 72, y: 590 }, { x: DONE_X - 74, y: 592 }, { x: DONE_X - 72, y: 528 }], INK);
    const star = stroke(
      stage,
      "star",
      Array.from({ length: 11 }, (_, k) => {
        const r = k % 2 ? 15 : 36;
        const t = (k / 10) * 2 * Math.PI;
        return { x: DONE_X + r * Math.sin(t), y: 352 - r * Math.cos(t) };
      }),
      INK,
      6,
    );
    const sparkles = [
      { x: DONE_X - 175, y: 280 },
      { x: DONE_X + 180, y: 250 },
      { x: DONE_X + 170, y: 520 },
    ].flatMap((c, k) => [
      stroke(stage, `sparkle ${k + 1} a`, [{ x: c.x - 18, y: c.y }, { x: c.x + 18, y: c.y }], accent, 6),
      stroke(stage, `sparkle ${k + 1} b`, [{ x: c.x, y: c.y - 18 }, { x: c.x, y: c.y + 18 }], accent, 6),
    ]);
    pen(cupLine);
    pen(handle(-1), 1);
    pen(handle(1), 1);
    pen(stem, 1);
    pen(foot);
    pen(cupFill, 3, 16);
    pen(star, 4);
    for (const s of sparkles) pen(s, -2);
    at += 4;
    const doneW = stage.measure(copy.done, { fontSize: 60, fontWeight: 800 }).width;
    const doneH = Math.round(60 * 1.3);
    // A loop around the word: a little more than one turn, wider than tall. It is made before the
    // word, so the word is drawn on top of it.
    const cy = LABEL_Y + 8 + doneH / 2;
    const loop = stroke(stage, "done circle", arc(DONE_X, cy, doneW / 2 + 46, doneH / 2 + 22, 0.62, 1.72, 48), accent, 8);
    write(handwriting(stage, "done", copy.done, DONE_X - doneW / 2, LABEL_Y, 60, INK), 4);
    pen(loop, 4);

    // The last line, underlined with a squiggle (made first, so the words are drawn over it).
    const tagSize = 46;
    const tagW = stage.measure(copy.tagline, { fontSize: tagSize, fontWeight: 700 }).width;
    const tagY = 872;
    const squiggle = stroke(
      stage,
      "tagline squiggle",
      Array.from({ length: 25 }, (_, k) => ({ x: (W - tagW) / 2 + (tagW * k) / 24, y: tagY + 8 + Math.round(tagSize * 1.3) + 14 + (k % 2 ? 6 : -6) })),
      accent,
      6,
    );
    write(handwriting(stage, "tagline", copy.tagline, (W - tagW) / 2, tagY, tagSize, INK, 700), -6);
    pen(squiggle, 0);
    // The whole sketch rests on screen for the last second: longer words (another language, or
    // typed in) make the writing longer, so the timeline is squeezed to fit when it runs past.
    const squeeze = Math.min(1, (LENGTH - FPS) / at);
    for (const item of plan) {
      item.start = Math.round(item.start * squeeze);
      item.end = Math.max(item.start + 3, Math.round(item.end * squeeze));
    }

    return (frame) => {
      for (const item of plan) {
        const p = interpolate(frame, [item.start, item.end], [0, 1], { easing: Easing.inOut(Easing.sin) });
        item.pose(p, frame);
      }
    };
  },
});
