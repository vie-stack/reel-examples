// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A recipe in steps: the dish and its ingredients, then one card per step with a drawing of it
// and a timer ring that counts the step's time down (sped up), and dots for the steps done. The
// recipe is in COPY (English or Vietnamese, the `lang` prop; `\n` breaks a line where it reads
// best); the drawings are SVG in this file.
//   reel check scene.ts --sheet · reel still scene.ts --frame 280 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { centerIn } from "@js-stack/reel/layout";
import { color, select } from "@js-stack/reel/schema";
import { circle, svg } from "@js-stack/reel/svg";

const W = 1080;
const H = 1920;
const FPS = 30;
const SIDE = 96;
const INTRO = 60;
const STEP = 90;
const OUTRO = 45;
const LENGTH = INTRO + 4 * STEP + OUTRO;
const ART = { x: (W - 560) / 2, y: 470, size: 560 };
const COPY = {
  en: {
    kicker: "3 INGREDIENTS · 10 MIN",
    title: "Banana pancakes",
    items: ["1 ripe banana", "2 eggs", "Pinch of cinnamon"],
    step: "STEP",
    timer: "timer",
    steps: [
      ["Mash the banana\nuntil smooth", 30],
      ["Whisk in the eggs\nand cinnamon", 45],
      ["Pour small circles\ninto a hot pan", 120],
      ["Flip, cook one more\nminute, then serve", 60],
    ],
    outro: "Done.\nBreakfast is served.",
  },
  vi: {
    kicker: "3 NGUYÊN LIỆU · 10 PHÚT",
    title: "Bánh chuối áp chảo",
    items: ["1 quả chuối chín", "2 quả trứng", "Chút bột quế"],
    step: "BƯỚC",
    timer: "hẹn giờ",
    steps: [
      ["Nghiền chuối\nthật mịn", 30],
      ["Đánh trứng\nvà quế vào", 45],
      ["Đổ từng vòng nhỏ\nvào chảo nóng", 120],
      ["Lật bánh, chín thêm\nmột phút rồi bày ra", 60],
    ],
    outro: "Xong.\nMời bạn ăn sáng.",
  },
} as const;

/** The drawing of each step, 560 px square: bowl of banana, batter, pan, stack on a plate. */
const ARTS = [
  `<ellipse cx="280" cy="330" rx="230" ry="60" fill="#e9dccb"/><path d="M50 330 Q280 620 510 330 Z" fill="#d9c7b0"/><circle cx="210" cy="320" r="38" fill="#f7e27b"/><circle cx="290" cy="300" r="38" fill="#f3d55b"/><circle cx="360" cy="330" r="38" fill="#f7e27b"/><circle cx="250" cy="350" r="34" fill="#f3d55b"/>`,
  `<ellipse cx="280" cy="330" rx="230" ry="60" fill="#e9dccb"/><ellipse cx="280" cy="335" rx="200" ry="46" fill="#f0c860"/><path d="M50 330 Q280 620 510 330 Z" fill="#d9c7b0"/><circle cx="230" cy="330" r="30" fill="#f4a024"/><circle cx="330" cy="325" r="30" fill="#f4a024"/><rect x="380" y="120" width="22" height="200" rx="10" fill="#8f8f9a"/>`,
  `<rect x="430" y="265" width="140" height="34" rx="16" fill="#3a3a40"/><circle cx="250" cy="280" r="200" fill="#2b2b30"/><circle cx="250" cy="280" r="176" fill="#3a3a40"/><circle cx="180" cy="230" r="58" fill="#f2c46b"/><circle cx="320" cy="240" r="58" fill="#f2c46b"/><circle cx="250" cy="350" r="58" fill="#e8b357"/>`,
  `<ellipse cx="280" cy="400" rx="250" ry="70" fill="#f4f1ec"/><ellipse cx="280" cy="392" rx="200" ry="52" fill="#e6e0d6"/><ellipse cx="280" cy="350" rx="170" ry="44" fill="#d99a45"/><ellipse cx="280" cy="335" rx="170" ry="44" fill="#eab65e"/><ellipse cx="280" cy="300" rx="170" ry="44" fill="#d99a45"/><ellipse cx="280" cy="285" rx="170" ry="44" fill="#eab65e"/><ellipse cx="280" cy="250" rx="170" ry="44" fill="#d99a45"/><ellipse cx="280" cy="235" rx="170" ry="44" fill="#f0c36e"/><circle cx="240" cy="220" r="22" fill="#f7e27b"/><circle cx="310" cy="228" r="22" fill="#f3d55b"/>`,
].map((body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 560">${body}</svg>`);

/** 90 as "1:30". */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#fff8ef",
  content: "detail",
  props: { lang: "en", accent: "#c2410c" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), accent: color({ label: "Accent" }) },
  async setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    stage.node({ name: "background", w: W, h: H, color: "#fff8ef", colorEnd: "#fde9d2" });
    const kicker = stage.node({ name: "kicker", x: SIDE, y: 140, text: copy.kicker, fontSize: 44, fontWeight: 800, color: props.accent });
    const title = stage.node({ name: "title", x: SIDE, y: 200, w: W - 2 * SIDE, text: copy.title, fontSize: 96, fontWeight: 900, color: "#2b1a0e" });
    while (!stage.fit(title).fits && title.fontSize > 56) title.fontSize -= 4;
    stage.node({ name: "plate", x: ART.x - 40, y: ART.y - 20, w: ART.size + 80, h: ART.size + 40, radius: 300, color: "#ffffff" });

    // The ingredients, as chips in a row, shown before the steps.
    const chips = stage.node({ name: "ingredients", x: SIDE, y: 1180, w: W - 2 * SIDE, layout: "column", gap: 20 });
    const chipNodes = copy.items.map((item, i) => {
      const chip = stage.node({ name: `ingredient ${i + 1}`, h: 92, padding: 28, radius: 46, color: "#ffffff", border: { width: 4, color: "#f3d9bd" }, layout: "row", align: "center" }, chips);
      stage.node({ name: `ingredient text ${i + 1}`, text: item, fontSize: 48, fontWeight: 700, color: "#2b1a0e" }, chip);
      return chip;
    });
    const intro = await svg(stage, ARTS[3]!, { name: "dish", x: ART.x, y: ART.y, w: ART.size, h: ART.size });

    const arts: { node: typeof intro.node; from: number }[] = [];
    // One sequence per step: its drawing, its card, its timer.
    for (const [i, [text, seconds]] of copy.steps.entries()) {
      const from = INTRO + i * STEP;
      const art = await svg(stage, ARTS[i]!, { name: `step ${i + 1} drawing`, x: ART.x, y: ART.y, w: ART.size, h: ART.size, hidden: true });
      stage.sequence({ from, durationInFrames: STEP }, (s) => {
        const label = s.node({ name: `step ${i + 1} label`, x: SIDE, y: 1170, text: `${copy.step} ${i + 1} / ${copy.steps.length}`, fontSize: 44, fontWeight: 800, color: props.accent });
        const line = s.node({ name: `step ${i + 1} text`, x: SIDE, y: 1236, w: W - 2 * SIDE, text, fontSize: 72, fontWeight: 800, color: "#2b1a0e", wrap: true, maxLines: 2, lineHeight: 86 });
        while (!s.fit(line).fits && line.fontSize > 52) {
          line.fontSize -= 4;
          line.lineHeight = Math.round(line.fontSize * 1.2);
        }
        const ringBox = { x: SIDE, y: 1440, w: 200, h: 200 };
        circle(s, { name: `step ${i + 1} timer track`, cx: ringBox.x + 100, cy: ringBox.y + 100, r: 86, stroke: "#f3d9bd", strokeWidth: 20 });
        const ring = circle(s, { name: `step ${i + 1} timer`, cx: ringBox.x + 100, cy: ringBox.y + 100, r: 86, stroke: props.accent, strokeWidth: 20, lineCap: "round" });
        const time = s.node({ name: `step ${i + 1} time`, text: clock(seconds), fontSize: 48, fontWeight: 900, color: "#2b1a0e" });
        centerIn(s, time, ringBox);
        const timerLabel = s.node({ name: `step ${i + 1} timer label`, x: SIDE + 240, y: 1512, text: `${copy.timer} ${clock(seconds)}`, fontSize: 48, color: "#6b4a2f" });
        return (local) => {
          const enter = spring({ frame: local, fps: FPS, config: { damping: 14, stiffness: 180 } });
          art.node.scale = interpolate(enter, [0, 1], [0.85, 1]);
          art.node.alpha = interpolate(local, [0, 8], [0, 1]);
          label.alpha = interpolate(local, [0, 8], [0, 1]);
          line.alpha = interpolate(local, [4, 12], [0, 1]);
          line.x = SIDE + interpolate(enter, [0, 1], [50, 0]);
          // The step's time counts down over most of the step, sped up.
          const left = interpolate(local, [12, STEP - 12], [seconds, 0], { easing: Easing.linear });
          ring.progress = left / seconds;
          time.text = clock(Math.ceil(left));
          timerLabel.alpha = interpolate(local, [8, 16], [0, 1]);
        };
      });
      arts.push({ node: art.node, from });
    }

    const dots = Array.from({ length: copy.steps.length }, (_, i) =>
      stage.node({ name: `dot ${i + 1}`, x: (W - (4 * 28 + 3 * 20)) / 2 + i * 48, y: 1760, w: 28, h: 28, radius: 14, color: "#f3d9bd" }),
    );
    const outroAt = INTRO + 4 * STEP;
    const outro = stage.node({ name: "outro", x: SIDE, y: 1240, w: W - 2 * SIDE, text: copy.outro, fontSize: 72, fontWeight: 900, color: "#2b1a0e", textAlign: "center", wrap: true, maxLines: 2, lineHeight: 86 });
    const black = stage.cover("#000000");

    return (frame) => {
      const head = interpolate(frame, [0, 12], [0, 1]);
      kicker.alpha = title.alpha = head;
      const inSteps = frame >= INTRO && frame < outroAt;
      // Each step's drawing shows in its step only.
      for (const a of arts) a.node.hidden = frame < a.from || frame >= a.from + STEP;
      intro.node.hidden = inSteps;
      intro.node.alpha = interpolate(frame, [0, 12], [0, 1]);
      if (frame >= outroAt) intro.node.scale = interpolate(spring({ frame: frame - outroAt, fps: FPS, config: { damping: 12 } }), [0, 1], [0.85, 1]);
      chips.alpha = frame < INTRO ? 1 : 0;
      chipNodes.forEach((c, i) => {
        c.alpha = interpolate(frame, [10 + i * 8, 18 + i * 8], [0, 1]);
      });
      dots.forEach((d, i) => {
        const at = INTRO + i * STEP;
        d.color = frame >= at ? props.accent : "#f3d9bd";
        d.alpha = frame >= INTRO ? 1 : 0;
      });
      outro.alpha = interpolate(frame, [outroAt, outroAt + 10], [0, 1]);
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
