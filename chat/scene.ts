// SPDX-License-Identifier: MIT-0 (copy, change and keep it closed; see the README)
// A text-message chat on a phone screen: a header with the contact, then messages one at a time,
// theirs on the left in grey after a typing indicator, yours on the right in the accent color,
// the older ones sliding up as the list grows, and "Seen" under your last one. The conversation
// is data: data.json (English and Vietnamese, the `lang` prop), or the `messages` input prop,
// one message per line.
//   reel check scene.ts --sheet · reel still scene.ts --frame 150 · reel render scene.ts
import { defineComposition, interpolate, spring, Easing } from "@js-stack/reel";
import { centerIn } from "@js-stack/reel/layout";
import { color, select, text } from "@js-stack/reel/schema";
import { path } from "@js-stack/reel/svg";
import data from "./data.json";

const W = 1080;
const H = 1920;
const FPS = 30;
const LENGTH = 14 * FPS;
const SIDE = 96;
const HEADER = 300;
// The messages live between the header and the composer; the newest sits on the bottom edge.
const LIST = { top: 340, bottom: 1660 };
const BUBBLE = { font: 50, line: 66, padX: 40, padY: 28, radius: 44, maxText: 720 };
const EMOJI = { font: 130, line: 156 };
// Space between two messages from the same side, and between the two sides.
const GAP = { same: 16, turn: 34 };
const TYPING = { w: 196, h: BUBBLE.line + 2 * BUBBLE.padY, dot: 24 };
const SEEN = { font: 44, line: 56, gap: 8 };
// Frames a step of the list takes to slide, and the least time between two steps.
const SLIDE = 12;
const STEP = 16;
const INCOMING = "#2a2a35";
const MUTED = "#9a9aab";

/** One message: who sends it, its words, and when it shows (seconds). */
interface Message {
  from: "me" | "them";
  text: string;
  at: number;
}

/**
 * The `messages` input prop: one message per line, `me: text` or `them: text`, and a time in
 * seconds if you want one (`them @4.5: text`). A line without a time comes 1.6 s after the last.
 */
function parseMessages(source: string): Message[] {
  const out: Message[] = [];
  for (const raw of source.split("\n")) {
    const m = /^\s*(me|them)\s*(?:@\s*(\d+(?:\.\d+)?)\s*s?)?\s*:\s*(.+?)\s*$/i.exec(raw);
    if (!m) continue;
    const at = m[2] ? Number(m[2]) : (out.at(-1)?.at ?? 0) + 1.6;
    out.push({ from: m[1]!.toLowerCase() === "me" ? "me" : "them", text: m[3]!, at });
  }
  return out;
}

/** A message of emoji only (up to three) is drawn large, with no bubble. */
const emojiOnly = (s: string) => /^(?:\p{Extended_Pictographic}[\uFE0F\u200D\p{Extended_Pictographic}\p{Emoji_Modifier}]*\s*){1,3}$/u.test(s.trim());

export default defineComposition({
  width: W,
  height: H,
  fps: FPS,
  durationInFrames: LENGTH,
  background: "#101014",
  content: "detail",
  props: { lang: "en", contact: "", messages: "", accent: "#5b4bdb" },
  schema: {
    lang: select(["en", "vi"], { label: "Language" }),
    contact: text({ label: "Contact (empty: the sample's)" }),
    messages: text({ label: "Messages (me: … / them: …, one per line; empty: the sample)", multiline: true }),
    accent: color({ label: "Your bubbles" }),
  },
  setup(stage, props) {
    const copy = data[props.lang === "vi" ? "vi" : "en"];
    const contact = props.contact.trim() || copy.contact;
    const given = parseMessages(props.messages);
    const messages: Message[] = (given.length ? given : (copy.messages as Message[])).slice(0, 14);

    // When each message shows (frames), and when the typing indicator before one of theirs starts.
    // Steps are kept STEP frames apart so each slide ends before the next begins.
    let last = 0;
    const timed = messages.map((m) => {
      let at = Math.round(m.at * FPS);
      let typing = -1;
      if (m.from === "them") {
        typing = Math.max(at - Math.min(54, Math.max(26, 18 + m.text.length * 0.6)), last + STEP);
        at = Math.max(at, typing + 24);
      } else at = Math.max(at, last + STEP);
      last = at;
      return { ...m, at: Math.round(at), typing: Math.round(typing) };
    });
    const shown = timed.filter((m) => m.at < LENGTH - STEP);
    const lastMine = shown.findLastIndex((m) => m.from === "me");
    const seenAt = lastMine >= 0 ? Math.max(shown[lastMine]!.at + 18, last + STEP) : LENGTH;

    stage.node({ name: "background", w: W, h: H, color: "#16161d", colorEnd: "#0c0c10" });

    // The list first, so the header and the composer are drawn over it; a message fades out
    // before it reaches the header.
    const today = stage.node({ name: "today", x: SIDE, w: W - 2 * SIDE, text: copy.today, fontSize: SEEN.font, fontWeight: 600, color: MUTED, textAlign: "center" });
    const items = shown.map((m, i) => {
      const mine = m.from === "me";
      if (emojiOnly(m.text)) {
        const width = Math.ceil(stage.measure(m.text, { fontSize: EMOJI.font }).width);
        const box = stage.node({ name: `message ${i + 1}`, x: mine ? W - SIDE - width : SIDE, w: width, h: EMOJI.line, pivotX: mine ? 1 : 0, pivotY: 1 });
        stage.node({ name: `message ${i + 1} text`, w: width, text: m.text, fontSize: EMOJI.font, lineHeight: EMOJI.line, color: "#ffffff" }, box);
        return { ...m, box, h: EMOJI.line };
      }
      const style = { fontSize: BUBBLE.font, fontWeight: 500, lineHeight: BUBBLE.line, maxWidth: BUBBLE.maxText, maxLines: 5 };
      // Narrower when the last line would hold one word alone, so the lines stay balanced.
      let lines = stage.measure(m.text, style);
      const orphan = (l: typeof lines) => l.lines.length > 1 && !/\s/.test(l.lines.at(-1)!.text.trim());
      for (let max = BUBBLE.maxText - 20; orphan(lines) && max >= BUBBLE.maxText * 0.6; max -= 20) {
        const narrower = stage.measure(m.text, { ...style, maxWidth: max });
        if (narrower.lines.length > lines.lines.length + 1) break;
        lines = narrower;
      }
      const tw = Math.ceil(lines.width);
      const w = tw + 2 * BUBBLE.padX;
      const h = lines.lines.length * BUBBLE.line + 2 * BUBBLE.padY;
      const box = stage.node({
        name: `message ${i + 1}`,
        x: mine ? W - SIDE - w : SIDE,
        w,
        h,
        radius: BUBBLE.radius,
        color: mine ? props.accent : INCOMING,
        pivotX: mine ? 1 : 0,
        pivotY: 1,
      });
      stage.node(
        { name: `message ${i + 1} text`, x: BUBBLE.padX, y: BUBBLE.padY, w: tw + 2, text: m.text, fontSize: BUBBLE.font, fontWeight: 500, lineHeight: BUBBLE.line, color: "#ffffff", wrap: true, maxLines: 5 },
        box,
      );
      return { ...m, box, h };
    });
    // One typing indicator, shown before each of their messages in the place that message takes.
    const typing = stage.node({ name: "typing", x: SIDE, w: TYPING.w, h: TYPING.h, radius: BUBBLE.radius, color: INCOMING, pivotX: 0, pivotY: 1 });
    const dots = [0, 1, 2].map((d) =>
      stage.node({ name: `dot ${d + 1}`, x: 46 + d * (TYPING.dot + 20), y: (TYPING.h - TYPING.dot) / 2, w: TYPING.dot, h: TYPING.dot, radius: TYPING.dot / 2, color: "#d4d4e0" }, typing),
    );
    const seen = stage.node({ name: "seen", x: W - SIDE - 400, w: 400, text: copy.seen, fontSize: SEEN.font, fontWeight: 600, color: MUTED, textAlign: "right" });

    // The header: an avatar with initials, the name, and a status that says when they type.
    stage.node({ name: "header", w: W, h: HEADER, color: "#1b1b24" });
    stage.node({ name: "header line", y: HEADER - 2, w: W, h: 2, color: "#ffffff14" });
    const avatar = stage.node({ name: "avatar", x: SIDE, y: 130, w: 128, h: 128, radius: 64, color: "#b8473a", colorEnd: "#8a2c55" });
    const initials = contact
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join("");
    const letters = stage.node({ name: "initials", text: initials, fontSize: 52, fontWeight: 800, color: "#ffffff" }, avatar);
    centerIn(stage, letters, avatar);
    const name = stage.node({ name: "contact", x: SIDE + 160, y: 140, w: W - 2 * SIDE - 160, text: contact, fontSize: 54, fontWeight: 800, color: "#ffffff" });
    while (!stage.fit(name).fits && name.fontSize > 36) name.fontSize -= 2;
    const status = stage.node({ name: "status", x: SIDE + 160, y: 204, w: W - 2 * SIDE - 160, text: copy.online, fontSize: 44, fontWeight: 500, color: "#6fd39a" });

    // The composer: a field with a placeholder and a send button.
    stage.node({ name: "composer", y: 1680, w: W, h: H - 1680, color: "#1b1b24" });
    const field = stage.node({ name: "field", x: SIDE, y: 1712, w: W - 2 * SIDE - 132, h: 108, radius: 54, color: "#262631" });
    const hint = stage.node({ name: "placeholder", text: copy.placeholder, fontSize: 44, fontWeight: 500, color: MUTED }, field);
    centerIn(stage, hint, field);
    hint.x = 40;
    const send = stage.node({ name: "send", x: W - SIDE - 108, y: 1712, w: 108, h: 108, radius: 54, color: props.accent });
    path(stage, { name: "send arrow", x: 30, y: 28, w: 48, h: 52, d: "M24 50 V6 M6 24 L24 6 L42 24", stroke: "#ffffff", strokeWidth: 8, lineCap: "round", lineJoin: "round" }, send);

    const black = stage.cover("#000000");

    /** Where each part of the list rests at a frame: the stack of what has shown, bottom-aligned. */
    type Key = "today" | "typing" | "seen" | number;
    function layout(frame: number): Map<Key, number> {
      const stack: { key: Key; h: number; gap: number }[] = [{ key: "today", h: SEEN.line, gap: 0 }];
      let prev: string | null = null;
      items.forEach((m, i) => {
        const gap = prev === null ? GAP.turn : prev === m.from ? GAP.same : GAP.turn;
        if (frame >= m.at) {
          stack.push({ key: i, h: m.h, gap });
          prev = m.from;
          if (i === lastMine && frame >= seenAt) stack.push({ key: "seen", h: SEEN.line, gap: SEEN.gap });
        } else if (m.typing >= 0 && frame >= m.typing) {
          stack.push({ key: "typing", h: TYPING.h, gap });
        }
      });
      const total = stack.reduce((sum, s) => sum + s.gap + s.h, 0);
      let y = LIST.bottom - total;
      const at = new Map<Key, number>();
      for (const s of stack) {
        y += s.gap;
        at.set(s.key, y);
        y += s.h;
      }
      return at;
    }
    const steps = [...new Set([0, ...shown.flatMap((m) => [m.typing, m.at]), seenAt])].filter((f) => f >= 0 && f < LENGTH).toSorted((a, b) => a - b);

    return (frame) => {
      // The list slides from the last step's places to this step's.
      const step = steps.findLast((f) => f <= frame) ?? 0;
      const from = layout(step - 1);
      const to = layout(step);
      const p = Easing.out(Easing.cubic)(Math.min(1, (frame - step) / SLIDE));
      const place = (key: Key): { y: number; alpha: number } | null => {
        const a = from.get(key);
        const b = to.get(key);
        if (b === undefined) return null;
        const y = a === undefined ? b : a + (b - a) * p;
        // Hidden once it no longer fits below the header; fading as it nears the header's edge.
        const was = a === undefined || a >= LIST.top ? 1 : 0;
        const is = b >= LIST.top ? 1 : 0;
        const edge = interpolate(y, [LIST.top - 70, LIST.top], [0, 1]);
        return { y, alpha: Math.min(edge, was + (is - was) * p) };
      };

      const t = place("today");
      today.y = t?.y ?? 0;
      today.alpha = (t?.alpha ?? 0) * interpolate(frame, [4, 14], [0, 1]);
      for (const m of items) {
        const at = place(items.indexOf(m));
        m.box.hidden = !at;
        if (!at) continue;
        const pop = spring({ frame: frame - m.at, fps: FPS, config: { damping: 14, stiffness: 240 } });
        m.box.y = at.y;
        m.box.scale = interpolate(pop, [0, 1], [0.6, 1]);
        m.box.alpha = at.alpha * interpolate(frame, [m.at, m.at + 5], [0, 1]);
      }
      // The typing indicator: in while they type, the dots lighting one after another.
      const now = items.find((m) => m.typing >= 0 && frame >= m.typing && frame < m.at);
      const ty = place("typing");
      typing.hidden = !now || !ty;
      if (now && ty) {
        const pop = spring({ frame: frame - now.typing, fps: FPS, config: { damping: 15, stiffness: 220 } });
        typing.y = ty.y;
        typing.scale = interpolate(pop, [0, 1], [0.6, 1]);
        typing.alpha = ty.alpha * interpolate(frame, [now.typing, now.typing + 5], [0, 1]);
        dots.forEach((dot, d) => {
          // Each dot lights for a third of an 18-frame beat.
          const phase = (((frame - now.typing - d * 6) % 18) + 18) % 18;
          const lit = interpolate(phase, [0, 5, 10], [0, 1, 0]);
          dot.alpha = 0.35 + 0.65 * lit;
          dot.y = (TYPING.h - TYPING.dot) / 2 - 8 * lit;
        });
      }
      status.text = now ? copy.typing : copy.online;
      status.color = now ? "#ffffff" : "#6fd39a";
      const s = place("seen");
      seen.hidden = !s;
      if (s) {
        seen.y = s.y;
        seen.alpha = s.alpha * interpolate(frame, [seenAt, seenAt + 8], [0, 1]);
      }
      avatar.scale = interpolate(spring({ frame, fps: FPS, config: { damping: 14 } }), [0, 1], [0.8, 1]);
      black.alpha = interpolate(frame, [LENGTH - 15, LENGTH - 1], [0, 1]);
    };
  },
});
