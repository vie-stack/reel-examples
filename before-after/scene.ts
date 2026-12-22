// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A before/after reveal: one room drawn twice (as SVG markup in this file), and a divider that
// sweeps across, comes back to the middle, sways, then leaves the "after" picture alone. The
// "after" side is a node with `clip: true` whose left edge is the divider. Put two photos of your
// own in place of `room()` (`src: "/before.jpg"`) and keep the rest.
//   reel check scene.ts --sheet · reel still scene.ts --frame 120 · reel render scene.ts
import { defineComposition, Easing, interpolate } from "@js-stack/reel";
import { centerIn } from "@js-stack/reel/layout";
import { color, select } from "@js-stack/reel/schema";
import { svg } from "@js-stack/reel/svg";

const S = 1080;
const FPS = 30;
const LENGTH = 10 * FPS;
const COPY = {
  en: { before: "BEFORE", after: "AFTER", title: "One weekend, one room" },
  vi: { before: "TRƯỚC", after: "SAU", title: "Một cuối tuần, một căn phòng" },
};

/** The room, drawn plain (before) or made over (after), 1080 px square. */
function room(after: boolean): string {
  const wall = after ? "#f2e2c4" : "#8d8b86";
  const floor = after ? "#c48a55" : "#5e5952";
  const parts = [
    `<rect width="1080" height="1080" fill="${wall}"/>`,
    `<rect y="760" width="1080" height="320" fill="${floor}"/>`,
    `<rect y="752" width="1080" height="14" fill="${after ? "#a86f3e" : "#4b4741"}"/>`,
  ];
  if (after) {
    parts.push(
      // A wide window with sky and sun, a frame on the wall, a shelf with books.
      `<rect x="560" y="140" width="400" height="360" rx="8" fill="#fbf7ee"/>`,
      `<rect x="580" y="160" width="360" height="320" fill="#9fd3f0"/>`,
      `<circle cx="850" cy="240" r="46" fill="#ffd76a"/>`,
      `<rect x="756" y="160" width="8" height="320" fill="#fbf7ee"/><rect x="580" y="316" width="360" height="8" fill="#fbf7ee"/>`,
      `<rect x="150" y="190" width="220" height="160" rx="6" fill="#2f4858"/><rect x="166" y="206" width="188" height="128" fill="#f6bd60"/>`,
      `<path d="M166 334 L240 260 L290 300 L354 240 L354 334 Z" fill="#84a59d"/>`,
      `<rect x="120" y="430" width="300" height="14" fill="#7a5134"/>`,
      `<rect x="140" y="370" width="26" height="60" fill="#e76f51"/><rect x="170" y="380" width="22" height="50" fill="#2a9d8f"/><rect x="196" y="366" width="28" height="64" fill="#264653"/><rect x="300" y="396" width="44" height="34" rx="6" fill="#e9c46a"/>`,
      // A rug, a teal sofa with cushions, a lamp, a plant.
      `<ellipse cx="520" cy="930" rx="380" ry="70" fill="#e07a5f"/><ellipse cx="520" cy="930" rx="300" ry="46" fill="#f2cc8f"/>`,
      `<rect x="250" y="560" width="560" height="120" rx="40" fill="#2a9d8f"/><rect x="220" y="640" width="620" height="140" rx="40" fill="#268c80"/>`,
      `<rect x="270" y="770" width="24" height="50" fill="#5b3b25"/><rect x="766" y="770" width="24" height="50" fill="#5b3b25"/>`,
      `<rect x="300" y="590" width="120" height="90" rx="24" fill="#f4a261"/><rect x="640" y="590" width="120" height="90" rx="24" fill="#e9c46a"/>`,
      `<rect x="905" y="520" width="10" height="260" fill="#3d3d3d"/><path d="M860 520 L960 520 L935 440 L885 440 Z" fill="#ffe8a3"/>`,
      `<rect x="70" y="690" width="110" height="100" rx="12" fill="#bc6c25"/>`,
      `<ellipse cx="100" cy="640" rx="34" ry="70" fill="#4f9d69"/><ellipse cx="150" cy="620" rx="34" ry="90" fill="#3f8a5a"/><ellipse cx="125" cy="660" rx="30" ry="56" fill="#5fb37a"/>`,
    );
  } else {
    parts.push(
      // A small window behind grey blinds, a bare bulb, boxes, an old grey sofa.
      `<rect x="600" y="180" width="300" height="280" fill="#6f6d69"/>`,
      ...Array.from({ length: 9 }, (_, i) => `<rect x="610" y="${192 + i * 30}" width="280" height="18" fill="#a3a19c"/>`),
      `<rect x="537" y="0" width="6" height="150" fill="#3a3a3a"/><circle cx="540" cy="168" r="22" fill="#d9d6c8"/>`,
      `<rect x="250" y="600" width="560" height="100" rx="12" fill="#6b6863"/><rect x="230" y="660" width="600" height="120" rx="12" fill="#5f5c57"/>`,
      `<rect x="250" y="770" width="20" height="40" fill="#3a3733"/><rect x="790" y="770" width="20" height="40" fill="#3a3733"/>`,
      `<rect x="80" y="620" width="170" height="150" fill="#a57c52"/><rect x="100" y="520" width="140" height="110" fill="#b88d60"/><rect x="80" y="690" width="170" height="10" fill="#8a6440"/>`,
      `<rect x="860" y="660" width="150" height="120" fill="#a57c52"/><rect x="860" y="710" width="150" height="10" fill="#8a6440"/>`,
      `<rect x="420" y="880" width="140" height="30" fill="#7c7770"/><rect x="600" y="920" width="90" height="24" fill="#7c7770"/>`,
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1080">${parts.join("")}</svg>`;
}

/** Where the divider is at a frame: off the right edge, across, back to the middle, a sway, then gone left. */
function split(frame: number): number {
  const ease = { easing: Easing.inOut(Easing.cubic) };
  if (frame < 100) return interpolate(frame, [30, 100], [S, 0], ease);
  if (frame < 150) return interpolate(frame, [100, 150], [0, S / 2], ease);
  if (frame < 230) return S / 2 + Math.sin(((frame - 150) / 80) * Math.PI * 2) * 140;
  return interpolate(frame, [230, 270], [S / 2, 0], ease);
}

export default defineComposition({
  width: S,
  height: S,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#000000",
  props: { lang: "en", handle: "#ffffff" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), handle: color({ label: "Divider" }) },
  async setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    await svg(stage, room(false), { name: "before", w: S, h: S });
    const side = stage.node({ name: "after side", x: S, w: 0, h: S, clip: true });
    const after = await svg(stage, room(true), { name: "after", w: S, h: S }, side);

    const divider = stage.node({ name: "divider", x: S, w: 8, h: S, color: props.handle, shadow: { color: "#00000066", blur: 12 } });
    const knob = stage.node({ name: "knob", x: S, y: S / 2 - 40, w: 80, h: 80, radius: 40, color: props.handle, shadow: { color: "#00000066", blur: 16 } });
    stage.node({ name: "knob dot", x: 28, y: 28, w: 24, h: 24, radius: 12, color: "#222222" }, knob);

    const pill = (name: string, text: string) => {
      const box = stage.node({ name, y: 72, h: 76, padding: 22, radius: 38, color: "#000000b0", layout: "row", align: "center" });
      stage.node({ name: `${name} text`, text, fontSize: 44, fontWeight: 800, color: "#ffffff" }, box);
      return box;
    };
    const before = pill("before label", copy.before);
    before.x = 72;
    const afterLabel = pill("after label", copy.after);
    // The pill is its text and the padding on both sides.
    afterLabel.x = S - 72 - (stage.measure(copy.after, { fontSize: 44, fontWeight: 800 }).width + 44);
    const band = stage.node({ name: "title band", y: S - 170, w: S, h: 130, color: "#000000c8" });
    const title = stage.node({ name: "title", x: 72, y: S - 140, w: S - 144, text: copy.title, fontSize: 60, fontWeight: 800, color: "#ffffff", textAlign: "center" });
    while (!stage.fit(title).fits && title.fontSize > 44) title.fontSize -= 2;
    centerIn(stage, title, { x: 0, y: S - 170, w: S, h: 130 }, { axis: "y" });
    const black = stage.cover("#000000");

    return (frame) => {
      const x = split(frame);
      side.x = x;
      side.w = S - x;
      after.node.x = -x;
      divider.x = x - 4;
      knob.x = x - 40;
      divider.alpha = knob.alpha = interpolate(frame, [30, 40, 260, 270], [0, 1, 1, 0]);
      // Each label shows while its side has room for it.
      before.alpha = interpolate(x, [220, 320], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      afterLabel.alpha = interpolate(x, [S - 320, S - 220], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      band.alpha = title.alpha = interpolate(frame, [0, 15], [0, 1]);
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
