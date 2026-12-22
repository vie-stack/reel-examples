// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A quote card in kinetic type: the quote comes in word by word, each line at its own size, the
// key words larger and in the accent color, then the source line and a slow zoom. Lines and sizes
// are in COPY (English or Vietnamese, the `lang` prop): `*word*` marks a word for the accent.
//   reel check scene.ts --sheet · reel still scene.ts --frame 200 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { color, select } from "@js-stack/reel/schema";

const S = 1080;
const FPS = 30;
const LENGTH = 9 * FPS;
const SIDE = 96;
// Each line: its words and its font size.
const COPY = {
  en: {
    lines: [
      ["Small steps", 92],
      ["*every* day", 120],
      ["beat big leaps", 72],
      ["*once* a year.", 120],
    ],
    source: "— a saying worth keeping",
  },
  vi: {
    lines: [
      ["Mỗi ngày", 92],
      ["*một* bước nhỏ", 104],
      ["hơn một bước dài", 72],
      ["*mỗi* năm.", 120],
    ],
    source: "— một câu đáng nhớ",
  },
} as const;

export default defineComposition({
  width: S,
  height: S,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#141414",
  content: "detail",
  props: { lang: "en", paper: "#f6f1e7", ink: "#151515", accent: "#d1495b" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), paper: color({ label: "Paper" }), ink: color({ label: "Ink" }), accent: color({ label: "Accent" }) },
  setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    stage.node({ name: "paper", w: S, h: S, color: props.paper });
    const frameBox = stage.node({ name: "frame", x: 48, y: 48, w: S - 96, h: S - 96, border: { width: 4, color: props.ink } });
    const mark = stage.node({ name: "quote mark", x: SIDE, y: 110, w: 72, h: 16, color: props.accent });
    const card = stage.node({ name: "quote", w: S, h: S });

    // Lay the lines out: each word measured, each line centered, the block centered on the card.
    const gapY = 14;
    const laid = copy.lines.map(([line, size]) => {
      const words = line.split(" ").map((raw) => {
        const accent = raw.startsWith("*");
        const text = raw.replaceAll("*", "");
        return { text, accent, width: stage.measure(text, { fontSize: size, fontWeight: 900 }).width };
      });
      const space = size * 0.3;
      const width = words.reduce((a, w) => a + w.width, 0) + space * (words.length - 1);
      return { words, size, space, width, height: Math.round(size * 1.1) };
    });
    const block = laid.reduce((a, l) => a + l.height, 0) + gapY * (laid.length - 1);
    let y = (S - block) / 2 - 30;
    let order = 0;
    const words: { node: ReturnType<typeof stage.node>; at: number; y: number }[] = [];
    // A marker stroke behind each accent word, drawn before the words so they stay on top.
    const marks: { node: ReturnType<typeof stage.node>; at: number; w: number }[] = [];
    for (const line of laid) {
      let x = (S - line.width) / 2;
      for (const w of line.words) {
        if (w.accent) {
          const node = stage.node({ name: `marker ${w.text}`, x: x - 10, y: y + line.height * 0.55, w: 0, h: line.height * 0.38, color: `${props.accent}33` }, card);
          marks.push({ node, at: 12 + order * 9 + 10, w: w.width + 20 });
        }
        order++;
        x += w.width + line.space;
      }
      y += line.height + gapY;
    }
    y = (S - block) / 2 - 30;
    order = 0;
    for (const line of laid) {
      let x = (S - line.width) / 2;
      for (const w of line.words) {
        const node = stage.node(
          { name: `word ${w.text}`, x, y, text: w.text, fontSize: line.size, fontWeight: 900, lineHeight: line.height, color: w.accent ? props.accent : props.ink },
          card,
        );
        words.push({ node, at: 12 + order * 9, y });
        order++;
        x += w.width + line.space;
      }
      y += line.height + gapY;
    }
    const lastWord = words.at(-1)!.at;
    const source = stage.node({ name: "source", x: SIDE, y: y + 30, w: S - 2 * SIDE, text: copy.source, fontSize: 44, color: props.ink, textAlign: "center" });
    const black = stage.cover("#000000");

    return (frame) => {
      frameBox.alpha = interpolate(frame, [0, 10], [0, 1]);
      mark.w = interpolate(frame, [0, 20], [0, 72], { easing: Easing.out(Easing.cubic) });
      for (const w of words) {
        const s = spring({ frame: frame - w.at, fps: FPS, config: { damping: 11, stiffness: 240 } });
        // A word is there or not: it lands with its scale, never half seen.
        w.node.alpha = frame >= w.at ? 1 : 0;
        w.node.scale = interpolate(s, [0, 1], [1.6, 1]);
        w.node.y = w.y + interpolate(s, [0, 1], [-18, 0]);
      }
      for (const m of marks) m.node.w = interpolate(frame, [m.at, m.at + 10], [0, m.w], { easing: Easing.out(Easing.quad) });
      source.alpha = interpolate(frame, [lastWord + 15, lastWord + 30], [0, 1]);
      // A slow push-in once the quote is whole.
      card.scale = interpolate(frame, [lastWord, LENGTH - 1], [1, 1.04], { easing: Easing.inOut(Easing.quad) });
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
