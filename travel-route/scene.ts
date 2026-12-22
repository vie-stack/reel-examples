// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A travel route on a map: a line draws itself from stop to stop, a dot travels on
// it, and each stop pops in with its name and day. The islands are made up and drawn as SVG in
// this file; the stops are in STOPS (place names are invented), the words in English and
// Vietnamese (the `lang` prop).
//   reel check scene.ts --sheet · reel still scene.ts --frame 330 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { color, select } from "@js-stack/reel/schema";
import { circle, path, svg } from "@js-stack/reel/svg";

const W = 1920;
const H = 1080;
const FPS = 30;
const LENGTH = 12 * FPS;
// Each stop: where it is, the day you get there, and on which side of the dot its label goes.
const STOPS = [
  { name: "Port Alder", x: 330, y: 800, day: 1, label: "below" },
  { name: "Saltmere", x: 660, y: 520, day: 2, label: "above" },
  { name: "Kestrel Bay", x: 1010, y: 700, day: 4, label: "below" },
  { name: "Hollow Peak", x: 1330, y: 430, day: 6, label: "above" },
  { name: "Lumen Cove", x: 1620, y: 690, day: 8, label: "below" },
] as const;
const COPY = {
  en: { kicker: "ISLAND HOPPING", title: "Five stops, eight days", day: "Day", total: "640 km by ferry and on foot" },
  vi: { kicker: "ĐI QUA CÁC ĐẢO", title: "Năm điểm dừng, tám ngày", day: "Ngày", total: "640 km bằng phà và đi bộ" },
};
const START = 40;
const LEG = 54;
const arrive = (i: number) => START + i * LEG;

/** The islands under the route, made up for this example. */
const MAP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
<rect width="1920" height="1080" fill="#9fd0e0"/>
<g fill="#bfe2ec"><circle cx="300" cy="300" r="180"/><circle cx="1500" cy="900" r="220"/><circle cx="1750" cy="200" r="160"/></g>
<g fill="#f2e6c9" stroke="#e3d2a8" stroke-width="10">
<path d="M150 760 C170 650 330 620 450 690 C560 760 520 900 400 950 C270 1000 130 900 150 760 Z"/>
<path d="M520 520 C540 400 700 360 800 430 C900 500 820 640 700 650 C590 660 505 610 520 520 Z"/>
<path d="M880 690 C900 590 1080 560 1170 640 C1260 720 1150 840 1030 830 C920 820 870 770 880 690 Z"/>
<path d="M1180 420 C1200 300 1400 260 1500 340 C1600 420 1500 540 1360 540 C1240 540 1165 500 1180 420 Z"/>
<path d="M1480 700 C1500 590 1700 560 1790 640 C1860 710 1780 850 1650 850 C1530 850 1465 790 1480 700 Z"/>
</g>
<g fill="#a8c97f"><circle cx="300" cy="850" r="60"/><circle cx="700" cy="500" r="50"/><circle cx="1050" cy="740" r="45"/><circle cx="1340" cy="380" r="70"/><circle cx="1690" cy="740" r="55"/></g>
<path d="M1310 395 L1340 330 L1370 395 Z" fill="#8a9a7a"/>
</svg>`;

/** A leg's curve: from one stop to the next, bowed a little to one side. */
function leg(i: number) {
  const a = STOPS[i]!;
  const b = STOPS[i + 1]!;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const bow = i % 2 ? 80 : -80;
  const c = { x: mx - ((b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y)) * bow, y: my + ((b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y)) * bow };
  const at = (t: number) => ({ x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t * t * b.y });
  // The curve's length at 64 points, so the dot moves with the drawn stroke (which grows by length).
  const lengths = [0];
  let prev = at(0);
  for (let k = 1; k <= 64; k++) {
    const p = at(k / 64);
    lengths.push(lengths[k - 1]! + Math.hypot(p.x - prev.x, p.y - prev.y));
    prev = p;
  }
  const total = lengths[64]!;
  const byLength = (u: number) => {
    const want = u * total;
    let k = 1;
    while (k < 64 && lengths[k]! < want) k++;
    const t = (k - 1 + (want - lengths[k - 1]!) / Math.max(1e-6, lengths[k]! - lengths[k - 1]!)) / 64;
    return at(Math.min(1, t));
  };
  return { a, b, c, byLength };
}

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#9fd0e0",
  content: "detail",
  props: { lang: "en", route: "#e4572e" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), route: color({ label: "Route" }) },
  async setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    await svg(stage, MAP, { name: "map", w: W, h: H });

    const legs = STOPS.slice(0, -1).map((_, i) => {
      const l = leg(i);
      const x0 = Math.min(l.a.x, l.b.x, l.c.x) - 10;
      const y0 = Math.min(l.a.y, l.b.y, l.c.y) - 10;
      const w = Math.max(l.a.x, l.b.x, l.c.x) - x0 + 10;
      const h = Math.max(l.a.y, l.b.y, l.c.y) - y0 + 10;
      const d = `M${l.a.x - x0} ${l.a.y - y0} Q${l.c.x - x0} ${l.c.y - y0} ${l.b.x - x0} ${l.b.y - y0}`;
      const shape = path(stage, { name: `leg ${i + 1}`, x: x0, y: y0, w, h, d, stroke: props.route, strokeWidth: 8, lineCap: "round", progress: 0 });
      return { ...l, shape };
    });

    const stops = STOPS.map((s, i) => {
      const ring = circle(stage, { name: `stop ${s.name}`, cx: s.x, cy: s.y, r: 18, fill: "#ffffff", stroke: props.route, strokeWidth: 8 });
      const card = stage.node({ name: `label ${s.name}`, h: 104, w: 260, radius: 16, color: "#ffffff", shadow: { color: "#00000033", blur: 18, y: 6 } });
      const name = stage.node({ name: `name ${s.name}`, text: s.name, fontSize: 36, fontWeight: 800, color: "#1d2b36" }, card);
      const day = stage.node({ name: `day ${s.name}`, text: `${copy.day} ${s.day}`, fontSize: 28, fontWeight: 700, color: "#a5361a" }, card);
      const textW = Math.max(stage.measure(s.name, { fontSize: 36, fontWeight: 800 }).width, stage.measure(day.text ?? "", { fontSize: 28, fontWeight: 700 }).width);
      card.w = Math.round(textW + 48);
      card.x = Math.round(s.x - card.w / 2);
      card.y = s.label === "above" ? s.y - 40 - 104 : s.y + 40;
      name.x = 24;
      name.y = 14;
      day.x = 24;
      day.y = 60;
      return { ring, card, at: arrive(i) };
    });
    const traveler = stage.node({ name: "traveler", w: 34, h: 34, radius: 17, color: props.route, border: { width: 6, color: "#ffffff" } });

    const panel = stage.node({ name: "title panel", x: 96, y: 72, w: 640, h: 150, radius: 20, color: "#1d2b36e8" });
    const kicker = stage.node({ name: "kicker", x: 32, y: 24, text: copy.kicker, fontSize: 28, fontWeight: 800, color: "#ffb38a" }, panel);
    const title = stage.node({ name: "title", x: 32, y: 66, w: 576, text: copy.title, fontSize: 52, fontWeight: 800, color: "#ffffff" }, panel);
    while (!stage.fit(title).fits && title.fontSize > 36) title.fontSize -= 2;
    const total = stage.node({ name: "total", y: 112, h: 72, padding: 20, radius: 36, color: "#1d2b36e8", layout: "row", align: "center" });
    stage.node({ name: "total text", text: copy.total, fontSize: 32, fontWeight: 700, color: "#ffffff" }, total);
    total.x = W - 96 - (stage.measure(copy.total, { fontSize: 32, fontWeight: 700 }).width + 40);
    const end = arrive(STOPS.length - 1);
    const black = stage.cover("#000000");

    return (frame) => {
      panel.alpha = interpolate(frame, [0, 12], [0, 1]);
      kicker.alpha = title.alpha = panel.alpha;
      let dot = STOPS[0] as { x: number; y: number };
      legs.forEach((l, i) => {
        const u = interpolate(frame, [arrive(i) + 6, arrive(i + 1)], [0, 1], { easing: Easing.inOut(Easing.sin) });
        l.shape.progress = u;
        if (u > 0) dot = l.byLength(u);
      });
      traveler.x = dot.x - 17;
      traveler.y = dot.y - 17;
      traveler.alpha = interpolate(frame, [START - 10, START, end, end + 8], [0, 1, 1, 0]);
      for (const s of stops) {
        const pop = spring({ frame: frame - s.at, fps: FPS, config: { damping: 11, stiffness: 220 } });
        s.ring.node.scale = interpolate(pop, [0, 1], [0, 1]);
        s.card.alpha = interpolate(frame, [s.at + 2, s.at + 10], [0, 1]);
        s.card.scale = interpolate(pop, [0, 1], [0.7, 1]);
      }
      total.alpha = interpolate(frame, [end + 15, end + 30], [0, 1]);
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
