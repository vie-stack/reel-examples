// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// Word-by-word captions, the talking-head style: bold words in groups of up to three, the word
// being said on a colored box that jumps from word to word. The speaker is a drawn silhouette;
// put your own clip or photo behind the captions instead. Words come from COPY (English or
// Vietnamese, the `lang` prop); each word gets the same share of the time.
//   reel check scene.ts --sheet · reel still scene.ts --frame 120 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { color, select } from "@js-stack/reel/schema";

const W = 1080;
const H = 1920;
const FPS = 30;
const LENGTH = 15 * FPS;
const SIDE = 96;
// The highlight's padding around the word being said, and the most that word grows.
const PAD = 12;
const POP = 1.08;
const COPY = {
  en: {
    tag: "MONDAY NOTES",
    script:
      "Nobody tells you this about starting something new. The first week feels slow. The second week feels slower. Then one morning, it just clicks. Keep going.",
  },
  vi: {
    tag: "GHI CHÚ THỨ HAI",
    script:
      "Không ai nói với bạn điều này khi bắt đầu việc mới. Tuần đầu thấy chậm. Tuần thứ hai còn chậm hơn. Rồi một sáng, mọi thứ bỗng vào guồng. Cứ tiếp tục nhé.",
  },
};

/** The script cut into groups of up to three words; a group ends at a comma or a full stop. */
function groups(script: string): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  for (const word of script.split(/\s+/).filter(Boolean)) {
    cur.push(word);
    if (cur.length === 3 || /[.,!?]$/.test(word)) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#14161f",
  content: "detail",
  props: { lang: "en", accent: "#ffd23f", backdrop: "#3b4a8c" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), accent: color({ label: "Highlight" }), backdrop: color({ label: "Backdrop" }) },
  setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    // The "camera": a soft gradient, a light behind the speaker, the speaker's silhouette.
    stage.node({ name: "backdrop", w: W, h: H, color: props.backdrop, colorEnd: "#14161f" });
    const glow = stage.node({ name: "glow", x: 140, y: 260, w: 800, h: 800, radius: 400, color: "#ffffff22" });
    const speaker = stage.node({ name: "speaker", x: 0, y: 0, w: W, h: H });
    stage.node({ name: "head", x: 380, y: 470, w: 320, h: 380, radius: 160, color: "#0d0f17", colorEnd: "#232842" }, speaker);
    stage.node({ name: "neck", x: 470, y: 820, w: 140, h: 120, color: "#0d0f17" }, speaker);
    stage.node({ name: "shoulders", x: 120, y: 900, w: 840, h: 1100, radius: 300, color: "#0d0f17", colorEnd: "#1b2036" }, speaker);
    // A shade under the captions so they read on any picture.
    stage.node({ name: "shade", y: 1080, w: W, h: 840, color: "#00000000", colorEnd: "#000000aa" });

    const tag = stage.node({ name: "tag", x: SIDE, y: 150, h: 84, padding: 22, radius: 8, color: "#00000088", layout: "row", align: "center" });
    stage.node({ name: "tag text", text: copy.tag, fontSize: 44, fontWeight: 800, color: "#ffffff" }, tag);
    const bar = stage.node({ name: "progress", x: 0, y: 0, w: 0, h: 10, color: props.accent });

    const parts = groups(copy.script);
    const words = parts.flat().length;
    const per = Math.floor((LENGTH - 45) / words);
    let start = 15;
    for (const [g, group] of parts.entries()) {
      const from = start;
      // The last group stays up to the end.
      const len = g === parts.length - 1 ? LENGTH - from : group.length * per;
      start += len;
      stage.sequence({ from, durationInFrames: len }, (s) => {
        // The box first, so the words are drawn over it.
        const box = s.node({ name: "highlight", h: 0, radius: 14, color: props.accent });
        let size = 104;
        const measure = () => group.map((w) => s.measure(w.toUpperCase(), { fontSize: size, fontWeight: 900 }).width);
        // The space between two words: a word space, the highlight's padding on both sides, and
        // room for either word to grow to POP times its size around its middle. So the box of
        // the word being said never reaches its neighbors, and a space always shows between them.
        const gaps = (widths: number[]) => widths.slice(1).map((w, i) => size * 0.3 + 2 * PAD + ((widths[i]! + w) * (POP - 1)) / 2);
        const width = (widths: number[]) => widths.reduce((a, b) => a + b, 0) + gaps(widths).reduce((a, b) => a + b, 0);
        let widths = measure();
        while (width(widths) * POP > W - 2 * SIDE && size > 56) {
          size -= 4;
          widths = measure();
        }
        const between = gaps(widths);
        let x = (W - width(widths)) / 2;
        const y = 1360;
        const nodes = group.map((w, i) => {
          const node = s.node({ name: `word ${w}`, x, y, text: w.toUpperCase(), fontSize: size, fontWeight: 900, color: "#ffffff" });
          x += widths[i]! + (between[i] ?? 0);
          return node;
        });
        const lineH = Math.round(size * 1.2);
        return (local) => {
          const at = Math.min(group.length - 1, Math.floor(local / per));
          const pop = spring({ frame: local - at * per, fps: FPS, config: { damping: 12, stiffness: 220 } });
          // Two frames in, so a group is already showing on its first frame: no empty frame between groups.
          const enter = spring({ frame: local + 2, fps: FPS, config: { damping: 14, stiffness: 200 } });
          nodes.forEach((n, i) => {
            n.y = y + interpolate(enter, [0, 1], [40, 0]);
            n.alpha = interpolate(enter, [0, 1], [0, 1]);
            n.color = i === at ? "#111111" : "#ffffff";
            // The spring overshoots: clamp it so the word stays inside the room it has.
            n.scale = i === at ? Math.min(POP, interpolate(pop, [0, 1], [0.85, 1.06])) : 1;
          });
          const cur = nodes[at]!;
          box.x = cur.x - PAD;
          box.w = widths[at]! + 2 * PAD;
          box.y = cur.y - 6;
          box.h = lineH + 12;
          box.scale = cur.scale;
          box.alpha = cur.alpha;
        };
      });
    }
    const black = stage.cover("#000000");

    return (frame) => {
      speaker.y = Math.sin((frame / FPS) * 1.6) * 6;
      glow.alpha = interpolate(Math.sin((frame / FPS) * 0.9), [-1, 1], [0.6, 1]);
      tag.alpha = interpolate(frame, [0, 12], [0, 1]);
      bar.w = interpolate(frame, [0, LENGTH - 1], [0, W], { easing: Easing.linear });
      black.alpha = interpolate(frame, [LENGTH - 15, LENGTH - 1], [0, 1]);
    };
  },
});
