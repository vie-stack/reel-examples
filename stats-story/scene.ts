// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A data story in four beats: a number that counts up, a bar chart, a line chart, and one big
// result to end on, each part sliding in over the last (@js-stack/reel/transitions). The numbers
// are in data.json, the words in English and Vietnamese (the `lang` prop). Made-up numbers.
//   reel check scene.ts --sheet · reel still scene.ts --frame 100 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { barChart, lineChart } from "@js-stack/reel/charts";
import { color, select } from "@js-stack/reel/schema";
import { slide, transitionSeries, type TransitionItem } from "@js-stack/reel/transitions";
import data from "./data.json";

const W = 1080;
const H = 1920;
const FPS = 30;
const SIDE = 96;
const PART = 120;
const T = 15;
const LENGTH = 4 * PART - 3 * T + 15;

/** 12480 as "12,480" (or "12.480" in Vietnamese), the same in every browser. */
const group = (n: number, sep: string) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#0e1a1f",
  content: "detail",
  props: { lang: "en", accent: "#f2a65a", panel: "#12262d" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), accent: color({ label: "Accent" }), panel: color({ label: "Background" }) },
  setup(stage, props) {
    const vi = props.lang === "vi";
    const copy = data[vi ? "vi" : "en"];
    const sep = vi ? "." : ",";
    const colors = [props.accent, "#5fb3a9", "#e76f51", "#8ab17d"];

    const backdrop = (s: Parameters<TransitionItem["build"]>[0], name: string) =>
      s.node({ name, w: W, h: H, color: props.panel, colorEnd: "#0a1317" });
    const heading = (s: Parameters<TransitionItem["build"]>[0], text: string, y = 220) => {
      const node = s.node({ name: "heading", x: SIDE, y, w: W - 2 * SIDE, text, fontSize: 64, fontWeight: 800, color: "#ffffff", wrap: true, maxLines: 2, lineHeight: 76 });
      while (!s.fit(node).fits && node.fontSize > 48) {
        node.fontSize -= 4;
        node.lineHeight = Math.round(node.fontSize * 1.18);
      }
      return node;
    };

    const counter: TransitionItem["build"] = (s) => {
      backdrop(s, "count background");
      const kicker = s.node({ name: "kicker", x: SIDE, y: 560, text: copy.kicker, fontSize: 48, fontWeight: 800, color: props.accent });
      const title = heading(s, copy.title, 630);
      const value = s.node({ name: "count", x: SIDE, y: 860, w: W - 2 * SIDE, text: "0", fontSize: 200, fontWeight: 900, color: "#ffffff" });
      const label = s.node({ name: "count label", x: SIDE, y: 1110, text: copy.loavesLabel, fontSize: 56, color: "#cfe3e0" });
      return (local) => {
        kicker.alpha = interpolate(local, [0, 10], [0, 1]);
        title.alpha = interpolate(local, [5, 18], [0, 1]);
        value.text = group(interpolate(local, [15, 80], [0, data.loaves], { easing: Easing.out(Easing.cubic) }), sep);
        label.alpha = interpolate(local, [30, 45], [0, 1]);
      };
    };

    const seasons: TransitionItem["build"] = (s) => {
      backdrop(s, "seasons background");
      heading(s, copy.seasonsTitle);
      barChart(s, {
        name: "seasons",
        x: SIDE,
        y: 420,
        w: W - 2 * SIDE,
        h: 1240,
        data: copy.seasons.map((label, i) => ({ label, value: data.seasons[i]! })),
        colors,
        fontSize: 48,
        from: 10,
        stagger: 8,
        format: (v) => group(v, sep),
      });
      return () => {};
    };

    const regulars: TransitionItem["build"] = (s) => {
      backdrop(s, "regulars background");
      heading(s, copy.regularsTitle);
      lineChart(s, {
        name: "regulars",
        x: SIDE,
        y: 520,
        w: W - 2 * SIDE,
        h: 1100,
        labels: copy.months,
        series: [{ label: copy.regularsTitle, values: data.regulars, color: props.accent }],
        fontSize: 44,
        gridLines: 4,
        lineWidth: 8,
        from: 10,
        durationInFrames: 60,
      });
      return () => {};
    };

    const result: TransitionItem["build"] = (s) => {
      backdrop(s, "result background");
      const big = s.node({ name: "result", x: SIDE, y: 700, w: W - 2 * SIDE, text: copy.endBig, fontSize: 260, fontWeight: 900, color: props.accent, textAlign: "center" });
      const small = s.node({ name: "result label", x: SIDE, y: 1040, w: W - 2 * SIDE, text: copy.endSmall, fontSize: 56, color: "#ffffff", textAlign: "center", wrap: true, maxLines: 2, lineHeight: 68 });
      return (local) => {
        const pop = spring({ frame: local - 8, fps: FPS, config: { damping: 10, stiffness: 180 } });
        big.scale = interpolate(pop, [0, 1], [0.6, 1]);
        big.alpha = interpolate(local, [8, 14], [0, 1]);
        small.alpha = interpolate(local, [24, 38], [0, 1]);
      };
    };

    const move = slide({ durationInFrames: T, direction: "left", push: true, easing: Easing.inOut(Easing.cubic) });
    transitionSeries(stage, [
      { durationInFrames: PART, build: counter, transition: move },
      { durationInFrames: PART, build: seasons, transition: move },
      { durationInFrames: PART, build: regulars, transition: move },
      { durationInFrames: PART + 15, build: result },
    ]);
    const black = stage.cover("#000000");
    return (frame) => {
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
