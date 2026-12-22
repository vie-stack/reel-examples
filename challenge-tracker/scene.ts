// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A 30-day challenge tracker: the day counter runs from day 1 to day 30 (slow, fast, slow), a
// grid of 30 squares fills as it goes, a bar and a page count follow, and a note marks each
// milestone. The challenge, the notes and the numbers are in COPY (English or Vietnamese, the
// `lang` prop); the colors are input props.
//   reel check scene.ts --sheet · reel still scene.ts --frame 380 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { color, select } from "@js-stack/reel/schema";

const W = 1080;
const H = 1920;
const FPS = 30;
const LENGTH = 14 * FPS;
const SIDE = 96;
const DAYS = 30;
const PAGES = 620;
const GRID = { cols: 6, cell: 112, gap: 22, y: 740 };
// The counter runs from frame RUN[0] (day 1) to RUN[1] (day 30).
const RUN = [40, 330];
const COPY = {
  en: {
    kicker: "30-DAY CHALLENGE",
    title: "Read 20 pages a day",
    day: "DAY",
    pages: "pages read",
    notes: [
      [1, "Day 1: harder than it sounds"],
      [7, "Day 7: it's a habit now"],
      [15, "Day 15: halfway, two books done"],
      [30, "Day 30: done. What's next?"],
    ],
  },
  vi: {
    kicker: "THỬ THÁCH 30 NGÀY",
    title: "Mỗi ngày đọc 20 trang",
    day: "NGÀY",
    pages: "trang đã đọc",
    notes: [
      [1, "Ngày 1: khó hơn mình tưởng"],
      [7, "Ngày 7: thành thói quen rồi"],
      [15, "Ngày 15: nửa chặng, xong hai cuốn"],
      [30, "Ngày 30: xong! Tiếp theo là gì?"],
    ],
  },
} as const;

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#0f1512",
  content: "detail",
  props: { lang: "en", accent: "#3ddc97", empty: "#1f2a25" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), accent: color({ label: "Filled" }), empty: color({ label: "Empty" }) },
  setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    stage.node({ name: "background", w: W, h: H, color: "#132019", colorEnd: "#0b0f0d" });
    const kicker = stage.node({ name: "kicker", x: SIDE, y: 150, text: copy.kicker, fontSize: 44, fontWeight: 800, color: props.accent });
    const title = stage.node({ name: "title", x: SIDE, y: 210, w: W - 2 * SIDE, text: copy.title, fontSize: 72, fontWeight: 900, color: "#ffffff" });
    while (!stage.fit(title).fits && title.fontSize > 48) title.fontSize -= 4;
    const dayWord = stage.node({ name: "day word", x: SIDE, y: 380, text: copy.day, fontSize: 64, fontWeight: 800, color: "#9fb3aa" });
    const dayNum = stage.node({ name: "day number", x: SIDE, y: 456, w: 600, pivotX: 0, pivotY: 1, text: "1", fontSize: 220, fontWeight: 900, color: "#ffffff" });
    // "/ 30" sits after the widest number the counter shows.
    const ofX = SIDE + stage.measure(String(DAYS), { fontSize: 220, fontWeight: 900 }).width + 28;
    const ofDays = stage.node({ name: "of days", x: ofX, y: 576, text: `/ ${DAYS}`, fontSize: 72, fontWeight: 800, color: "#9fb3aa" });

    const gridW = GRID.cols * GRID.cell + (GRID.cols - 1) * GRID.gap;
    const gx = (W - gridW) / 2;
    const cells = Array.from({ length: DAYS }, (_, i) =>
      stage.node({
        name: `day ${i + 1}`,
        x: gx + (i % GRID.cols) * (GRID.cell + GRID.gap),
        y: GRID.y + Math.floor(i / GRID.cols) * (GRID.cell + GRID.gap),
        w: GRID.cell,
        h: GRID.cell,
        radius: 24,
        color: props.empty,
      }),
    );
    const barY = GRID.y + 5 * (GRID.cell + GRID.gap) + 30;
    stage.node({ name: "bar track", x: SIDE, y: barY, w: W - 2 * SIDE, h: 24, radius: 12, color: props.empty });
    const bar = stage.node({ name: "bar", x: SIDE, y: barY, w: 0, h: 24, radius: 12, color: props.accent });
    const pages = stage.node({ name: "pages", x: SIDE, y: barY + 60, text: "0", fontSize: 72, fontWeight: 900, color: "#ffffff" });
    const pagesLabel = stage.node({ name: "pages label", x: SIDE, y: barY + 150, text: copy.pages, fontSize: 44, color: "#9fb3aa" });
    const notes = copy.notes.map(([day, text]) => ({
      day,
      node: stage.node({ name: `note day ${day}`, x: SIDE, y: barY + 240, w: W - 2 * SIDE, text, fontSize: 52, fontWeight: 800, color: "#ffffff" }),
    }));
    for (const n of notes) while (!stage.fit(n.node).fits && n.node.fontSize > 44) n.node.fontSize -= 2;
    const black = stage.cover("#000000");

    /** The day shown at a frame: slow at the start and the end, fast in the middle. */
    const dayAt = (frame: number) => 1 + Math.floor(interpolate(frame, RUN, [0, DAYS - 1 + 0.999], { easing: Easing.inOut(Easing.quad) }));

    return (frame) => {
      const day = dayAt(frame);
      const intro = interpolate(frame, [0, 14], [0, 1]);
      kicker.alpha = title.alpha = dayWord.alpha = dayNum.alpha = ofDays.alpha = intro;
      dayNum.text = String(day);
      // The number kicks a little each time the day changes.
      const changed = Array.from({ length: 6 }, (_, k) => frame - k).findIndex((f) => f >= 0 && dayAt(f) !== day);
      const since = changed < 0 ? 6 : changed;
      dayNum.scale = interpolate(since, [0, 5], [1.08, 1]);
      cells.forEach((c, i) => {
        const lit = i < day && frame >= RUN[0]!;
        c.color = lit ? props.accent : props.empty;
        c.scale = lit && i === day - 1 ? interpolate(since, [0, 5], [1.12, 1]) : 1;
      });
      const share = frame < RUN[0]! ? 0 : day / DAYS;
      bar.w = (W - 2 * SIDE) * share;
      pages.text = String(Math.round(PAGES * share));
      pages.alpha = pagesLabel.alpha = intro;
      const current = notes.filter((n) => day >= n.day && frame >= RUN[0]!).at(-1);
      for (const n of notes) {
        const shown = n === current;
        n.node.alpha = shown ? 1 : 0;
      }
      const end = spring({ frame: frame - RUN[1]!, fps: FPS, config: { damping: 9, stiffness: 200 } });
      if (frame >= RUN[1]!) dayNum.scale = interpolate(end, [0, 1], [1.3, 1]);
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
