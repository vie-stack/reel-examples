# Text-message chat

![A frame of the video](still.jpg)

A chat on a phone screen, one message at a time: a header with the contact's avatar and name, their messages on the left in grey after a typing indicator (three dots lighting in turn, and "typing…" under the name), yours on the right in the accent color. Each bubble pops in and the older ones slide up; the oldest fade out before they reach the header. "Seen" shows under your last message. Bubbles fit their words up to a maximum width and wrap to more lines; a message of emoji only is drawn large, with no bubble.

1080x1920 (9:16), 14 s, 30 fps, English and Vietnamese (the `lang` input prop). No asset files: everything is
drawn in code.

```sh
reel check scene.ts --sheet     # problems, if any, and the whole timeline in one image
reel studio scene.ts            # edit it, with its input props in the Inputs panel
reel render scene.ts            # out/scene.mp4
```

**Change**: the conversation is data. The samples are in `data.json`: for each language the contact, the header and composer words, and `messages`, a list of `{ "from": "them" | "me", "text", "at" }` (`at` in seconds). To write your own without touching a file, use the input props (Reel Studio's Inputs panel, or `props` in `scene.ts`):

- `messages`: one message per line, `them: text` or `me: text`, with a time if you want one (`them @4.5: text`; a line without one comes 1.6 s after the last). Empty: the sample of `lang`.
- `contact`: the name in the header (its initials go in the avatar). Empty: the sample's.
- `accent`: the color of your bubbles and the send button.

Their messages get a typing indicator before them (longer for longer messages), and messages too close together are moved later so each one has its moment. Up to 14 messages; those that would show in the last half second are left out. Emoji are drawn in one color, as silhouettes: shapes such as 🙌 👍 🔥 read well, faces less so.

## License

MIT-0 (MIT No Attribution): copy it into your project, change it and keep it closed, with no
notice to keep. The videos you render are yours.
