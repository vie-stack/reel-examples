// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A "POV:" text meme with punchy timing: the setup line stays on top, and hard cuts below it jump
// through the night, each landing with a snap zoom; the last one shakes. Every beat is a line in
// COPY (English or Vietnamese, the `lang` prop) with its length in frames and its colors.
//   reel check scene.ts --sheet · reel still scene.ts --frame 300 · reel render scene.ts
import { defineComposition, Easing, interpolate, random, spring } from "@js-stack/reel";
import { select } from "@js-stack/reel/schema";

const W = 1080;
const H = 1920;
const FPS = 30;
const SIDE = 96;

interface Beat {
  big: string;
  small: string;
  frames: number;
  bg: string;
  ink: string;
  shake?: boolean;
}

const COPY: Record<"en" | "vi", { pov: string; beats: Beat[] }> = {
  en: {
    pov: "POV: you said “just one more episode” at 11 pm",
    beats: [
      { big: "11:02 PM", small: "one more, then sleep", frames: 66, bg: "#1b1f3b", ink: "#ffffff" },
      { big: "12:47 AM", small: "okay, this is the last one", frames: 60, bg: "#2a1b3d", ink: "#ffffff" },
      { big: "2:31 AM", small: "the plot can't end like THIS", frames: 54, bg: "#3d1b2a", ink: "#ffd3d3" },
      { big: "7:00 AM", small: "why am I like this", frames: 120, bg: "#f4d35e", ink: "#111111", shake: true },
    ],
  },
  vi: {
    pov: "POV: bạn bảo “xem thêm một tập thôi”\nlúc 11 giờ đêm",
    beats: [
      { big: "23:02", small: "một tập nữa rồi ngủ", frames: 66, bg: "#1b1f3b", ink: "#ffffff" },
      { big: "00:47", small: "ok, tập cuối thật đấy", frames: 60, bg: "#2a1b3d", ink: "#ffffff" },
      { big: "02:31", small: "không thể kết thúc THẾ NÀY", frames: 54, bg: "#3d1b2a", ink: "#ffd3d3" },
      { big: "07:00", small: "sao mình lại thế này", frames: 120, bg: "#f4d35e", ink: "#111111", shake: true },
    ],
  },
};
const INTRO = 50;
const LENGTH = INTRO + COPY.en.beats.reduce((a, b) => a + b.frames, 0);

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#000000",
  content: "detail",
  props: { lang: "en" },
  schema: { lang: select(["en", "vi"], { label: "Language" }) },
  setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    // The beats first, so the setup line on top is drawn over them.
    let from = INTRO;
    for (const [i, beat] of copy.beats.entries()) {
      stage.sequence({ from, durationInFrames: beat.frames }, (s) => {
        s.node({ name: `beat ${i + 1} background`, w: W, h: H, color: beat.bg });
        const group = s.node({ name: `beat ${i + 1}`, w: W, h: H });
        const big = s.node({ name: `time ${i + 1}`, x: SIDE, y: 800, w: W - 2 * SIDE, text: beat.big, fontSize: 210, fontWeight: 900, color: beat.ink, textAlign: "center" }, group);
        while (!s.fit(big).fits && big.fontSize > 120) big.fontSize -= 6;
        const small = s.node(
          { name: `line ${i + 1}`, x: SIDE, y: 1080, w: W - 2 * SIDE, text: beat.small, fontSize: 64, fontWeight: 700, color: beat.ink, textAlign: "center", wrap: true, maxLines: 2, lineHeight: 76 },
          group,
        );
        return (local) => {
          // A snap zoom on the cut, the second line a beat later.
          const snap = spring({ frame: local, fps: FPS, config: { damping: 12, stiffness: 320 } });
          group.scale = interpolate(snap, [0, 1], [1.25, 1]);
          small.alpha = interpolate(local, [8, 9], [0, 1]);
          if (beat.shake) {
            const strength = interpolate(local, [0, 40], [1, 0.25], { easing: Easing.out(Easing.quad) });
            group.x = (random(`x${local}`) - 0.5) * 36 * strength;
            group.y = (random(`y${local}`) - 0.5) * 36 * strength;
          }
        };
      });
      from += beat.frames;
    }

    const top = stage.node({ name: "pov band", w: W, h: 520, color: "#000000" });
    const pov = stage.node({ name: "pov", x: SIDE, y: 200, w: W - 2 * SIDE, text: copy.pov, fontSize: 72, fontWeight: 800, color: "#ffffff", wrap: true, maxLines: 4, lineHeight: 86 });
    while (!stage.fit(pov).fits && pov.fontSize > 48) {
      pov.fontSize -= 4;
      pov.lineHeight = Math.round(pov.fontSize * 1.2);
    }
    const black = stage.cover("#000000");

    return (frame) => {
      // The setup line pops in, then the band shrinks to make room for the beats.
      const pop = spring({ frame: frame - 4, fps: FPS, config: { damping: 13, stiffness: 260 } });
      pov.alpha = interpolate(frame, [4, 8], [0, 1]);
      pov.scale = interpolate(pop, [0, 1], [0.8, 1]);
      const lift = interpolate(frame, [INTRO - 6, INTRO + 4], [0, 1], { easing: Easing.out(Easing.cubic) });
      top.h = interpolate(lift, [0, 1], [H, 520]);
      pov.y = interpolate(lift, [0, 1], [760, 200]);
      black.alpha = interpolate(frame, [LENGTH - 10, LENGTH - 1], [0, 1]);
    };
  },
});
