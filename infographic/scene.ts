// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// An animated data infographic, "Coffee in numbers": a board of five panels on one grid that
// build one after the other. A number that counts up, a row of ten people with some of them
// marked, a donut that fills slice by slice, bars that grow, and a four-step flow joined by
// lines; then the takeaway and the source. Every number and label is an input prop (the Inputs
// panel); a label left empty keeps the language's word (the `lang` prop: English or
// Vietnamese, each with its own number format). The data is made up.
//   reel check scene.ts --sheet · reel still scene.ts --frame 440 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import type { Node, Stage } from "@js-stack/reel";
import { color, number, select, text } from "@js-stack/reel/schema";
import { arcPath, line, path } from "@js-stack/reel/svg";

const W = 1920;
const H = 1080;
const FPS = 30;
const LENGTH = 15 * FPS;
const PAPER = "#f4f1ea";
const CARD = "#ffffff";
const INK = "#1f2430";
const MUTED = "#555c69";
const TRACK = "#ebe6dd";
// The grid: a 96 px margin (the title-safe area), three columns of 556 px with 30 px between.
const LEFT = 96;
const COL = 556;
const GAP = 30;
const PAD = 32;
const colX = (i: number) => LEFT + i * (COL + GAP);
const ROW1 = { y: 206, h: 294 };
const ROW2 = { y: 524, h: 340 };
const SMOOTH = Easing.out(Easing.cubic);

const COPY = {
  en: {
    title: "Coffee in numbers",
    subtitle: "One year of coffee in a small town",
    year: "In one year",
    unit: "cups of coffee poured in town",
    daily: "Every day",
    of: (n: string) => `${n} in 10`,
    people: "adults drink at least one cup of coffee a day",
    mix: "What people order",
    mixNames: ["Espresso", "Filter", "Cold brew", "Other"],
    ages: "Cups a day, by age",
    ageNames: ["18–29", "30–44", "45–64", "65+"],
    flow: "From bean to cup",
    steps: ["Harvest", "Roast", "Grind", "Brew"],
    takeaway: "Seven in ten adults start the day with coffee, and most of it is espresso.",
    source: "Source: sample data, made up for this example.",
  },
  vi: {
    title: "Cà phê qua những con số",
    subtitle: "Một năm cà phê ở một thị trấn nhỏ",
    year: "Trong một năm",
    unit: "ly cà phê được pha trong thị trấn",
    daily: "Mỗi ngày",
    of: (n: string) => `${n} trên 10`,
    people: "người lớn uống ít nhất một ly cà phê mỗi ngày",
    mix: "Mọi người gọi gì",
    mixNames: ["Espresso", "Cà phê phin", "Ủ lạnh", "Khác"],
    ages: "Số ly mỗi ngày, theo tuổi",
    ageNames: ["18–29", "30–44", "45–64", "65+"],
    flow: "Từ hạt đến ly",
    steps: ["Thu hái", "Rang", "Xay", "Pha"],
    takeaway: "Bảy trên mười người lớn bắt đầu ngày mới với cà phê, phần lớn là espresso.",
    source: "Nguồn: dữ liệu mẫu, tự đặt ra cho ví dụ này.",
  },
};

/** How many decimals a number is written with (at most 2): 41.5 has one. */
const decimalsOf = (v: number) => Math.min(2, (String(v).split(".")[1] ?? "").length);

/** A number in the language's format, the same in every browser: 1,234.5 or 1.234,5. */
function format(v: number, decimals: number, vi: boolean): string {
  const [whole, part] = Math.abs(v).toFixed(decimals).split(".");
  const grouped = whole!.replace(/\B(?=(\d{3})+(?!\d))/g, vi ? "." : ",");
  return `${v < 0 ? "-" : ""}${grouped}${part ? (vi ? "," : ".") + part : ""}`;
}

/** A mix of two #rrggbb colors: `t` 0 is `a`, 1 is `b`. */
function mix(a: string, b: string, t: number): string {
  const ch = (c: string, i: number) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
  const out = [0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, "0"));
  return `#${out.join("")}`;
}

/** Shrinks a text's font (and line height) a step at a time until it fits its box. */
function shrinkToFit(stage: Stage, node: Node, min: number) {
  const ratio = node.lineHeight ? node.lineHeight / node.fontSize : 0;
  while (!stage.fit(node).fits && node.fontSize > min) {
    node.fontSize -= 2;
    if (ratio) node.lineHeight = Math.round(node.fontSize * ratio);
  }
}

// A person, flat, in a 48x96 box: a round head and a body with arms and legs.
const PERSON =
  "M12 13a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z" +
  "M8 30h32a8 8 0 0 1 8 8v26a4 4 0 0 1 -8 0v-22h-2v50a5 5 0 0 1 -10 0v-28h-8v28a5 5 0 0 1 -10 0v-50h-2v22a4 4 0 0 1 -8 0v-26a8 8 0 0 1 8 -8Z";

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: PAPER,
  content: "detail",
  props: {
    lang: "en",
    accent: "#b4472a",
    title: "",
    cups: 1284500,
    unit: "",
    daily: 7,
    mix1: 41.5,
    mix2: 27,
    mix3: 18.5,
    mix4: 13,
    mixName1: "",
    mixName2: "",
    mixName3: "",
    mixName4: "",
    age1: 1.4,
    age2: 2.3,
    age3: 2.6,
    age4: 1.9,
    ageName1: "",
    ageName2: "",
    ageName3: "",
    ageName4: "",
    step1: "",
    step2: "",
    step3: "",
    step4: "",
    takeaway: "",
    source: "",
  },
  schema: {
    lang: select(["en", "vi"], { label: "Language" }),
    accent: color({ label: "Accent" }),
    title: text({ label: "Title" }),
    cups: number({ label: "Cups in a year", min: 0, step: 1 }),
    unit: text({ label: "Cups: label" }),
    daily: number({ label: "Daily drinkers (of 10)", min: 0, max: 10, step: 1 }),
    mix1: number({ label: "Order 1 (%)", min: 0, step: 0.5 }),
    mix2: number({ label: "Order 2 (%)", min: 0, step: 0.5 }),
    mix3: number({ label: "Order 3 (%)", min: 0, step: 0.5 }),
    mix4: number({ label: "Order 4 (%)", min: 0, step: 0.5 }),
    mixName1: text({ label: "Order 1: name" }),
    mixName2: text({ label: "Order 2: name" }),
    mixName3: text({ label: "Order 3: name" }),
    mixName4: text({ label: "Order 4: name" }),
    age1: number({ label: "Age group 1: cups a day", min: 0, step: 0.1 }),
    age2: number({ label: "Age group 2: cups a day", min: 0, step: 0.1 }),
    age3: number({ label: "Age group 3: cups a day", min: 0, step: 0.1 }),
    age4: number({ label: "Age group 4: cups a day", min: 0, step: 0.1 }),
    ageName1: text({ label: "Age group 1: name" }),
    ageName2: text({ label: "Age group 2: name" }),
    ageName3: text({ label: "Age group 3: name" }),
    ageName4: text({ label: "Age group 4: name" }),
    step1: text({ label: "Step 1" }),
    step2: text({ label: "Step 2" }),
    step3: text({ label: "Step 3" }),
    step4: text({ label: "Step 4" }),
    takeaway: text({ label: "Takeaway", multiline: true }),
    source: text({ label: "Source" }),
  },
  setup(stage, props) {
    const vi = props.lang === "vi";
    const copy = COPY[vi ? "vi" : "en"];
    const or = (typed: string, word: string) => (typed.trim() ? typed : word);
    const accent = /^#[0-9a-f]{6}$/i.test(props.accent) ? props.accent : "#b4472a";
    const pop = (frame: number, at: number) => spring({ frame: frame - at, fps: FPS, config: { damping: 14, stiffness: 160 } });

    /** A white card on the grid that fades and rises in at `at`; its contents are its children. */
    const cards: { node: Node; at: number; y: number }[] = [];
    const card = (name: string, x: number, row: { y: number; h: number }, w: number, at: number, heading: string) => {
      const node = stage.node({ name, x, y: row.y, w, h: row.h, color: CARD, radius: 16 });
      stage.node({ name: `${name} heading`, x: PAD, y: 26, w: w - 2 * PAD, text: heading, fontSize: 26, fontWeight: 700, color: MUTED }, node);
      cards.push({ node, at, y: row.y });
      return node;
    };

    // Header: the title and a line under it.
    const title = stage.node({ name: "title", x: LEFT, y: 56, w: 1728, text: or(props.title, copy.title), fontSize: 68, fontWeight: 800, color: INK });
    shrinkToFit(stage, title, 44);
    const subtitle = stage.node({ name: "subtitle", x: LEFT, y: 148, w: 1728, text: copy.subtitle, fontSize: 30, color: MUTED });
    const rule = stage.node({ name: "rule", x: LEFT, y: 190, w: 0, h: 4, color: accent });

    // 1. A big number that counts up (frames 30 to 105).
    const yearCard = card("year card", colX(0), ROW1, COL, 24, copy.year);
    const cups = Math.max(0, props.cups);
    const cupDecimals = decimalsOf(cups);
    const count = stage.node({ name: "cups", x: PAD, y: 80, w: COL - 2 * PAD, text: format(cups, cupDecimals, vi), fontSize: 96, fontWeight: 800, color: accent }, yearCard);
    shrinkToFit(stage, count, 48);
    const unit = stage.node({ name: "cups label", x: PAD, y: 194, w: COL - 2 * PAD, text: or(props.unit, copy.unit), fontSize: 30, lineHeight: 38, wrap: true, maxLines: 2, color: INK }, yearCard);
    shrinkToFit(stage, unit, 24);

    // 2. Ten people, `daily` of them marked one by one (frames 78 to 170).
    const pictoW = 2 * COL + GAP;
    const dailyCard = card("daily card", colX(1), ROW1, pictoW, 78, copy.daily);
    const daily = Math.round(Math.max(0, Math.min(10, props.daily)));
    const share = stage.node({ name: "daily share", x: PAD, y: 72, w: 380, text: copy.of(String(daily)), fontSize: 88, fontWeight: 800, color: accent }, dailyCard);
    shrinkToFit(stage, share, 48);
    const people = stage.node({ name: "daily label", x: PAD, y: 184, w: 380, text: copy.people, fontSize: 30, lineHeight: 38, wrap: true, maxLines: 2, color: INK }, dailyCard);
    shrinkToFit(stage, people, 24);
    const figures = Array.from({ length: 10 }, (_, i) =>
      path(stage, { name: `person ${i + 1}`, x: pictoW - PAD - 10 * 48 - 9 * 20 + i * 68, y: 120, w: 48, h: 96, d: PERSON, fill: TRACK }, dailyCard),
    );

    // 3. A donut that fills slice by slice (frames 168 to 246), with its key.
    const mixCard = card("mix card", colX(0), ROW2, COL, 160, copy.mix);
    const mixValues = [props.mix1, props.mix2, props.mix3, props.mix4].map((v) => Math.max(0, v));
    const mixTotal = mixValues.reduce((a, b) => a + b, 0) || 1;
    const mixDecimals = Math.max(...mixValues.map(decimalsOf));
    const tints = [0, 0.3, 0.55, 0.75].map((t) => mix(accent, CARD, t));
    const D = 208;
    const donutY = 96;
    let at = 0;
    const slices = mixValues.map((v, i) => {
      const start = at;
      at += v / mixTotal;
      const shape = path(stage, { name: `slice ${i + 1}`, x: PAD, y: donutY, w: D, h: D, d: "", fill: tints[i] }, mixCard);
      return { shape, start, end: at, from: 172 + i * 18 };
    });
    const names = [props.mixName1, props.mixName2, props.mixName3, props.mixName4].map((n, i) => or(n, copy.mixNames[i]!));
    const keyX = PAD + D + 32;
    const keyW = COL - PAD - keyX;
    const keys = mixValues.map((v, i) => {
      const y = donutY + D / 2 - 2 * 52 + i * 52 + 8;
      const row = stage.node({ name: `key ${i + 1}`, x: keyX, y, w: keyW, h: 36 }, mixCard);
      stage.node({ name: `key ${i + 1} swatch`, x: 0, y: 9, w: 18, h: 18, radius: 4, color: tints[i] }, row);
      const name = stage.node({ name: `key ${i + 1} name`, x: 30, y: 0, w: keyW - 30 - 84, text: names[i]!, fontSize: 26, color: INK }, row);
      shrinkToFit(stage, name, 24);
      stage.node({ name: `key ${i + 1} value`, x: keyW - 80, y: 0, w: 80, text: `${format(v, mixDecimals, vi)}%`, fontSize: 26, fontWeight: 700, color: INK, textAlign: "right" }, row);
      return row;
    });

    // 4. Bars that grow, one per age group (frames 232 to 300).
    const ageCard = card("age card", colX(1), ROW2, COL, 226, copy.ages);
    const ageValues = [props.age1, props.age2, props.age3, props.age4].map((v) => Math.max(0, v));
    const ageMax = Math.max(...ageValues) || 1;
    const ageDecimals = Math.max(1, ...ageValues.map(decimalsOf));
    const ageNames = [props.ageName1, props.ageName2, props.ageName3, props.ageName4].map((n, i) => or(n, copy.ageNames[i]!));
    const barX = PAD + 104;
    const barMax = COL - PAD - barX - 76;
    const bars = ageValues.map((v, i) => {
      const y = 104 + i * 54;
      const label = stage.node({ name: `age ${i + 1} name`, x: PAD, y, w: 96, text: ageNames[i]!, fontSize: 26, color: INK }, ageCard);
      shrinkToFit(stage, label, 24);
      stage.node({ name: `age ${i + 1} track`, x: barX, y: y + 4, w: barMax, h: 28, radius: 6, color: TRACK }, ageCard);
      const bar = stage.node({ name: `age ${i + 1} bar`, x: barX, y: y + 4, w: 0, h: 28, radius: 6, color: v === ageMax ? accent : tints[1] }, ageCard);
      const value = stage.node({ name: `age ${i + 1} value`, x: barX + barMax + 12, y, w: 64, text: format(v, ageDecimals, vi), fontSize: 26, fontWeight: 700, color: INK, textAlign: "right" }, ageCard);
      return { bar, value, v, from: 236 + i * 8 };
    });

    // 5. Four steps joined by lines (frames 296 to 366).
    const flowCard = card("flow card", colX(2), ROW2, COL, 290, copy.flow);
    const stepNames = [props.step1, props.step2, props.step3, props.step4].map((n, i) => or(n, copy.steps[i]!));
    const R = 38;
    const cell = (COL - 2 * PAD) / 4;
    const cy = 162;
    const links = [0, 1, 2].map((i) => {
      const x1 = PAD + cell * (i + 0.5) + R + 8;
      return line(stage, { name: `link ${i + 1}`, x1, y1: cy, x2: x1 + cell - 2 * R - 16, y2: cy, stroke: accent, strokeWidth: 4, progress: 0 }, flowCard);
    });
    const steps = stepNames.map((name, i) => {
      const cx = PAD + cell * (i + 0.5);
      const dot = stage.node({ name: `step ${i + 1}`, x: cx - R, y: cy - R, w: 2 * R, h: 2 * R, radius: R, color: accent }, flowCard);
      stage.node({ name: `step ${i + 1} number`, x: 0, y: R - 18, w: 2 * R, text: String(i + 1), fontSize: 30, lineHeight: 36, fontWeight: 800, color: CARD, textAlign: "center" }, dot);
      const label = stage.node({ name: `step ${i + 1} name`, x: cx - cell / 2 + 4, y: cy + R + 16, w: cell - 8, text: name, fontSize: 26, lineHeight: 32, wrap: true, maxLines: 2, color: INK, textAlign: "center" }, flowCard);
      shrinkToFit(stage, label, 24);
      return { dot, label, from: 300 + i * 18 };
    });

    // The takeaway and the source (frames 372 to 400), on the bottom of the grid.
    const mark = stage.node({ name: "takeaway mark", x: LEFT, y: 898, w: 8, h: 0, color: accent });
    const takeaway = stage.node({ name: "takeaway", x: LEFT + 32, y: 892, w: 1728 - 32, text: or(props.takeaway, copy.takeaway), fontSize: 44, lineHeight: 54, wrap: true, maxLines: 2, fontWeight: 700, color: INK });
    shrinkToFit(stage, takeaway, 30);
    // A takeaway on two lines starts higher, so the source stays inside the title-safe area.
    const lines = Math.max(1, stage.fit(takeaway).lines.length);
    takeaway.y = lines > 1 ? 872 : 892;
    mark.y = takeaway.y + 6;
    const source = stage.node({ name: "source", x: LEFT + 32, y: takeaway.y + lines * takeaway.lineHeight + 12, w: 1728 - 32, text: or(props.source, copy.source), fontSize: 24, color: MUTED });

    return (frame) => {
      const fade = (from: number, to: number) => interpolate(frame, [from, to], [0, 1], { easing: SMOOTH });
      title.alpha = fade(0, 16);
      title.y = 56 + 24 * (1 - fade(0, 20));
      subtitle.alpha = fade(8, 24);
      rule.w = 1728 * fade(10, 50);

      for (const c of cards) {
        c.node.alpha = fade(c.at, c.at + 14);
        c.node.y = c.y + 28 * (1 - fade(c.at, c.at + 18));
      }

      // The count eases out, so the last digits settle slowly.
      count.text = format(interpolate(frame, [32, 105], [0, cups], { easing: Easing.out(Easing.cubic) }), cupDecimals, vi);
      unit.alpha = fade(56, 72);

      share.alpha = fade(106, 116);
      people.alpha = fade(114, 128);
      figures.forEach((f, i) => {
        const p = pop(frame, 92 + i * 3);
        f.node.scale = interpolate(p, [0, 1], [0.4, 1]);
        f.node.alpha = interpolate(frame, [92 + i * 3, 96 + i * 3], [0, 1]);
        f.fill = i < daily && frame >= 110 + i * 6 ? accent : TRACK;
      });
      share.text = copy.of(String(Math.min(daily, Math.max(Math.min(daily, 1), Math.floor((frame - 110) / 6) + 1))));

      for (const s of slices) {
        const t = interpolate(frame, [s.from, s.from + 16], [0, 1], { easing: Easing.inOut(Easing.cubic) });
        const end = s.start + (s.end - s.start) * t;
        s.shape.node.hidden = end <= s.start;
        s.shape.d = end > s.start ? arcPath(D / 2, D / 2, D / 2, s.start, end, D * 0.3) : "";
      }
      keys.forEach((k, i) => {
        k.alpha = fade(slices[i]!.from, slices[i]!.from + 12);
        k.x = keyX + 16 * (1 - fade(slices[i]!.from, slices[i]!.from + 16));
      });

      for (const b of bars) {
        const t = interpolate(frame, [b.from, b.from + 40], [0, 1], { easing: Easing.out(Easing.cubic) });
        b.bar.w = (barMax * b.v * t) / ageMax;
        b.value.text = format(b.v * t, ageDecimals, vi);
        b.value.alpha = fade(b.from, b.from + 10);
      }

      steps.forEach((s, i) => {
        s.dot.scale = interpolate(pop(frame, s.from), [0, 1], [0.3, 1]);
        s.dot.alpha = interpolate(frame, [s.from, s.from + 5], [0, 1]);
        s.label.alpha = fade(s.from + 6, s.from + 18);
        const link = links[i];
        if (link) link.progress = interpolate(frame, [s.from + 6, s.from + 18], [0, 1], { easing: Easing.inOut(Easing.quad) });
      });

      mark.h = (lines > 1 ? 96 : 44) * fade(372, 386);
      takeaway.alpha = fade(376, 392);
      takeaway.x = LEFT + 32 + 24 * (1 - fade(376, 394));
      source.alpha = fade(390, 404);
    };
  },
});
