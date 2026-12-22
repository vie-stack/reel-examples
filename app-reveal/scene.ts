// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// An app feature reveal: a phone rises in with a made-up to-do app on its screen, then three
// callouts come in one by one, each with a line drawn to the part of the screen it is about while
// that part comes to life (a progress ring fills, tasks tick off, the button pulses). Everything
// is drawn with boxes and shapes; the words are in English and Vietnamese (the `lang` prop).
//   reel check scene.ts --sheet · reel still scene.ts --frame 300 · reel render scene.ts
import { defineComposition, Easing, interpolate, spring } from "@js-stack/reel";
import { color, select } from "@js-stack/reel/schema";
import { circle, line } from "@js-stack/reel/svg";

const W = 1920;
const H = 1080;
const FPS = 30;
const LENGTH = 12 * FPS;
const PHONE = { x: 300, y: 110, w: 440, h: 880 };
const SCREEN = { x: PHONE.x + 20, y: PHONE.y + 20, w: PHONE.w - 40, h: PHONE.h - 40 };
const COL = 900;
const COPY = {
  en: {
    kicker: "NEW APP",
    title: "Your day, sorted",
    screenTitle: "Today",
    tasks: ["Call the plumber", "Buy oat milk", "Send the slides"],
    button: "+ Add a task",
    done: "done",
    callouts: [
      ["See the day at a glance", "One ring for everything due today"],
      ["Tick tasks off as you go", "Done ones go grey, the ring fills"],
      ["Add a task in one tap", "Type it, say it, or paste it"],
    ],
  },
  vi: {
    kicker: "ỨNG DỤNG MỚI",
    title: "Một ngày gọn gàng",
    screenTitle: "Hôm nay",
    tasks: ["Gọi thợ sửa ống", "Mua sữa yến mạch", "Gửi bản trình bày"],
    button: "+ Thêm việc",
    done: "xong",
    callouts: [
      ["Nhìn cả ngày trong một vòng", "Mọi việc hôm nay trong một vòng tròn"],
      ["Đánh dấu xong từng việc", "Việc xong chuyển xám, vòng tròn đầy dần"],
      ["Thêm việc chỉ một chạm", "Gõ, nói hoặc dán vào"],
    ],
  },
};
// When each callout comes in.
const CALLOUT = [90, 170, 250];

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#eef0f6",
  content: "detail",
  props: { lang: "en", accent: "#4f46e5" },
  schema: { lang: select(["en", "vi"], { label: "Language" }), accent: color({ label: "Accent" }) },
  setup(stage, props) {
    const copy = COPY[props.lang === "vi" ? "vi" : "en"];
    stage.node({ name: "background", w: W, h: H, color: "#f4f5fa", colorEnd: "#e3e6f2", gradient: "horizontal" });
    stage.node({ name: "glow", x: PHONE.x - 160, y: 140, w: PHONE.w + 320, h: 820, radius: 410, color: `${props.accent}1f` });

    // The phone: a body, the screen (children clipped to it), and the app on it.
    const phone = stage.node({ name: "phone", ...PHONE, radius: 64, color: "#16161d", shadow: { color: "#1a1a4a40", blur: 60, y: 24 } });
    const screen = stage.node({ name: "screen", x: 20, y: 20, w: SCREEN.w, h: SCREEN.h, radius: 46, color: "#ffffff", clip: true }, phone);
    stage.node({ name: "notch", x: SCREEN.w / 2 - 60, y: 14, w: 120, h: 30, radius: 15, color: "#16161d" }, screen);
    stage.node({ name: "screen title", x: 36, y: 80, text: copy.screenTitle, fontSize: 44, fontWeight: 800, color: "#16161d" }, screen);
    // The ring: a pale full circle and the accent arc that fills.
    const ringCenter = { x: SCREEN.w / 2, y: 260 };
    circle(stage, { name: "ring track", cx: ringCenter.x, cy: ringCenter.y, r: 84, stroke: "#e6e7f2", strokeWidth: 22 }, screen);
    const ring = circle(stage, { name: "ring", cx: ringCenter.x, cy: ringCenter.y, r: 84, stroke: props.accent, strokeWidth: 22, lineCap: "round", progress: 0 }, screen);
    const ringText = stage.node({ name: "ring value", x: ringCenter.x - 70, y: ringCenter.y - 24, w: 140, text: "0/3", fontSize: 40, fontWeight: 800, color: "#16161d", textAlign: "center" }, screen);
    const tasks = copy.tasks.map((t, i) => {
      const row = stage.node({ name: `task ${i + 1}`, x: 24, y: 400 + i * 96, w: SCREEN.w - 48, h: 80, radius: 18, color: "#f3f4fa" }, screen);
      const box = stage.node({ name: `check ${i + 1}`, x: 20, y: 22, w: 36, h: 36, radius: 10, color: "#ffffff", border: { width: 4, color: "#c7c9db" } }, row);
      const label = stage.node({ name: `task text ${i + 1}`, x: 76, y: 22, w: SCREEN.w - 48 - 96, text: t, fontSize: 28, fontWeight: 600, color: "#16161d" }, row);
      while (!stage.fit(label).fits && label.fontSize > 24) label.fontSize -= 1;
      return { row, box, label };
    });
    const button = stage.node({ name: "add button", x: 24, y: SCREEN.h - 130, w: SCREEN.w - 48, h: 88, radius: 44, color: props.accent, layout: "row", justify: "center", align: "center" }, screen);
    stage.node({ name: "add text", text: copy.button, fontSize: 32, fontWeight: 800, color: "#ffffff" }, button);

    const kicker = stage.node({ name: "kicker", x: COL, y: 150, text: copy.kicker, fontSize: 32, fontWeight: 800, color: props.accent });
    const title = stage.node({ name: "title", x: COL, y: 196, w: W - 96 - COL, text: copy.title, fontSize: 96, fontWeight: 900, color: "#16161d" });
    while (!stage.fit(title).fits && title.fontSize > 56) title.fontSize -= 4;

    // The callouts, and where on the screen each one points.
    const targets = [
      { x: SCREEN.x + ringCenter.x + 100, y: SCREEN.y + ringCenter.y },
      { x: SCREEN.x + SCREEN.w - 30, y: SCREEN.y + 400 + 96 + 40 },
      { x: SCREEN.x + SCREEN.w - 30, y: SCREEN.y + SCREEN.h - 86 },
    ];
    const callouts = copy.callouts.map(([head, body], i) => {
      const y = 400 + i * 190;
      const card = stage.node({ name: `callout ${i + 1}`, x: COL, y, w: W - 96 - COL, h: 150, radius: 24, color: "#ffffff", shadow: { color: "#1a1a4a1f", blur: 30, y: 10 } });
      stage.node({ name: `callout dot ${i + 1}`, x: 32, y: 40, w: 20, h: 20, radius: 10, color: props.accent }, card);
      const headNode = stage.node({ name: `callout title ${i + 1}`, x: 72, y: 26, w: W - 96 - COL - 104, text: head, fontSize: 40, fontWeight: 800, color: "#16161d" }, card);
      while (!stage.fit(headNode).fits && headNode.fontSize > 30) headNode.fontSize -= 2;
      const bodyNode = stage.node({ name: `callout text ${i + 1}`, x: 72, y: 84, w: W - 96 - COL - 104, text: body, fontSize: 30, color: "#5a5c70" }, card);
      while (!stage.fit(bodyNode).fits && bodyNode.fontSize > 24) bodyNode.fontSize -= 1;
      const t = targets[i]!;
      const link = line(stage, { name: `callout line ${i + 1}`, x1: COL - 12, y1: y + 50, x2: t.x, y2: t.y, stroke: props.accent, strokeWidth: 4, progress: 0 });
      const end = stage.node({ name: `target ${i + 1}`, x: t.x - 10, y: t.y - 10, w: 20, h: 20, radius: 10, color: props.accent, border: { width: 4, color: "#ffffff" } });
      return { card, link, end, at: CALLOUT[i]! };
    });
    const black = stage.cover("#000000");

    return (frame) => {
      const rise = spring({ frame, fps: FPS, config: { damping: 16, stiffness: 120 } });
      phone.y = PHONE.y + interpolate(rise, [0, 1], [500, 0]);
      kicker.alpha = interpolate(frame, [20, 32], [0, 1]);
      title.alpha = interpolate(frame, [26, 40], [0, 1]);
      title.x = COL + interpolate(frame, [26, 46], [40, 0], { easing: Easing.out(Easing.cubic) });

      for (const c of callouts) {
        const s = spring({ frame: frame - c.at, fps: FPS, config: { damping: 14, stiffness: 200 } });
        c.card.alpha = interpolate(frame, [c.at, c.at + 8], [0, 1]);
        c.card.x = COL + interpolate(s, [0, 1], [60, 0]);
        c.link.progress = interpolate(frame, [c.at + 6, c.at + 24], [0, 1], { easing: Easing.out(Easing.cubic) });
        c.link.node.alpha = c.end.alpha = interpolate(frame, [c.at + 6, c.at + 8, c.at + 70, c.at + 80], [0, 1, 1, 0.25]);
        c.end.scale = interpolate(frame, [c.at + 22, c.at + 28], [0, 1]);
      }

      // The app comes to life with its callout: the first task ticks off with the ring's
      // callout, the other two with the tasks' callout; the ring fills a third for each.
      let fill = 0;
      let done = 0;
      tasks.forEach((t, i) => {
        const at = i === 0 ? CALLOUT[0]! + 24 : CALLOUT[1]! + 6 + i * 18;
        const on = interpolate(frame, [at, at + 6], [0, 1]);
        if (on >= 0.5) done++;
        fill += interpolate(frame, [at, at + 20], [0, 1 / 3], { easing: Easing.out(Easing.cubic) });
        t.box.color = on >= 0.5 ? props.accent : "#ffffff";
        t.box.border = { width: 4, color: on >= 0.5 ? props.accent : "#c7c9db" };
        t.label.color = on >= 0.5 ? "#5a5c70" : "#16161d";
      });
      ring.progress = fill;
      ringText.text = `${done}/3`;
      const pulse = spring({ frame: frame - (CALLOUT[2]! + 20), fps: FPS, config: { damping: 6, stiffness: 260 } });
      button.scale = frame >= CALLOUT[2]! + 20 ? interpolate(pulse, [0, 1], [0.9, 1]) : 1;
      black.alpha = interpolate(frame, [LENGTH - 12, LENGTH - 1], [0, 1]);
    };
  },
});
