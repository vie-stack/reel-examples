// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A top-5 countdown: five numbered cards, filled in from #5 at the bottom up to #1 at the top, the
// newest one lit, then a question to end on. The list is in data.json (English and Vietnamese,
// the `lang` prop); the colors are input props.
//   reel check scene.ts --sheet · reel still scene.ts --frame 400 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { centerIn } from "@js-stack/reel/layout";
import { color, select } from "@js-stack/reel/schema";
import data from "./data.json";

const W = 1080;
const H = 1920;
const FPS = 30;
const LENGTH = 15 * FPS;
const SIDE = 96;
const ROW = { top: 560, h: 210, gap: 30 };
// #5 comes in at frame 45, then one card every 66 frames; the outro follows the last.
const FIRST = 45;
const EVERY = 66;

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#101014",
  content: "detail",
  props: { lang: "en", accent: "#d81f43", card: "#1e1e26" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), accent: color({ label: "Accent" }), card: color({ label: "Card" }) },
  setup(stage, props) {
    const copy = data[props.lang === "vi" ? "vi" : "en"];
    stage.node({ name: "background", w: W, h: H, color: "#18141f", colorEnd: "#0b0b0e" });
    const kicker = stage.node({ name: "kicker", x: SIDE, y: 150, h: 84, padding: 24, radius: 12, color: props.accent, layout: "row", align: "center" });
    stage.node({ name: "kicker text", text: copy.kicker, fontSize: 56, fontWeight: 900, color: "#ffffff" }, kicker);
    const title = stage.node({ name: "title", x: SIDE, y: 250, w: W - 2 * SIDE, text: copy.title, fontSize: 84, fontWeight: 900, color: "#ffffff", wrap: true, maxLines: 3, lineHeight: 96 });
    while (!stage.fit(title).fits && title.fontSize > 56) {
      title.fontSize -= 4;
      title.lineHeight = Math.round(title.fontSize * 1.15);
    }

    // Rank 1 on top. Each row: a card, a badge with the number, the title and a note.
    const rows = copy.items.map((item, i) => {
      const rank = i + 1;
      const y = ROW.top + i * (ROW.h + ROW.gap);
      const card = stage.node({ name: `card ${rank}`, x: SIDE, y, w: W - 2 * SIDE, h: ROW.h, radius: 28, color: props.card, border: { width: 4, color: "#ffffff14" } });
      const badge = stage.node({ name: `badge ${rank}`, x: 24, y: 25, w: 160, h: 160, radius: 24, color: "#2b2b36" }, card);
      const num = stage.node({ name: `rank ${rank}`, text: String(rank), fontSize: 96, fontWeight: 900, color: "#ffffff" }, badge);
      centerIn(stage, num, badge);
      const name = stage.node({ name: `item ${rank}`, x: 216, y: 44, w: 640, text: item.title, fontSize: 52, fontWeight: 800, color: "#ffffff" }, card);
      while (!stage.fit(name).fits && name.fontSize > 40) name.fontSize -= 2;
      const note = stage.node({ name: `note ${rank}`, x: 216, y: 120, w: 640, text: item.note, fontSize: 44, color: "#b9b9c8" }, card);
      while (!stage.fit(note).fits && note.fontSize > 36) note.fontSize -= 2;
      // #5 first: the bottom row comes in first.
      const at = FIRST + (copy.items.length - 1 - i) * EVERY;
      return { card, badge, y, at };
    });
    const outro = stage.node({ name: "outro", x: SIDE, y: 1760, w: W - 2 * SIDE, text: copy.outro, fontSize: 48, fontWeight: 800, color: "#ffffff", textAlign: "center" });
    while (!stage.fit(outro).fits && outro.fontSize > 40) outro.fontSize -= 2;
    const end = FIRST + copy.items.length * EVERY;
    const black = stage.cover("#000000");

    return (frame) => {
      const head = spring({ frame, fps: FPS, config: { damping: 15 } });
      kicker.alpha = interpolate(frame, [0, 10], [0, 1]);
      kicker.scale = interpolate(head, [0, 1], [1.4, 1]);
      title.alpha = interpolate(frame, [6, 20], [0, 1]);
      title.y = 250 + interpolate(head, [0, 1], [30, 0]);
      // The card that came in last: the lowest rank shown so far.
      const latest = rows.find((r) => frame >= r.at);
      for (const r of rows) {
        const s = spring({ frame: frame - r.at, fps: FPS, config: { damping: 13, stiffness: 160 } });
        r.card.alpha = interpolate(frame, [r.at, r.at + 8], [0, 1]);
        r.card.x = SIDE + interpolate(s, [0, 1], [80, 0]);
        r.card.scale = interpolate(s, [0, 1], [0.92, 1]);
        const lit = r === latest && frame < end;
        r.badge.color = lit || (frame >= end && r === rows[0]) ? props.accent : "#2b2b36";
        r.card.border = { width: 4, color: lit ? props.accent : "#ffffff14" };
      }
      outro.alpha = interpolate(frame, [end, end + 12], [0, 1]);
      outro.y = 1760 + interpolate(frame, [end, end + 12], [24, 0], { easing: Easing.out(Easing.quad) });
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
