// Checks every example with reel: `reel check` in each language it has (English as written, and
// Vietnamese in a copy whose `lang` prop starts as "vi"), and with --render a render of each to
// out/<name>.mp4. Any problem, even an info, fails. Pass folder names to check only those.
//
// Environment: REEL_BIN, the command that runs reel (default: the reel checkout in .reel-cli);
// REEL_CHROME, the browser reel draws in.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const [cmd, ...pre] = (process.env.REEL_BIN ?? `node ${join(ROOT, ".reel-cli/packages/reel/bin/reel.js")}`).split(" ");
const args = process.argv.slice(2);
const render = args.includes("--render");
const only = args.filter((a) => !a.startsWith("--"));
const ENTRIES = ["scene.ts", "scene.tsx"];

/** Runs reel in a folder and returns its JSON answer (the last line it prints). */
function reel(dir, ...rest) {
  let out;
  try {
    out = execFileSync(cmd, [...pre, ...rest, "--no-daemon", "--json"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 300_000 });
  } catch (e) {
    out = e.stdout ?? "";
    if (!out.trim()) throw e;
  }
  return JSON.parse(out.trim().split("\n").at(-1));
}

/** The problems `reel check` finds, as lines to print. */
function check(dir, entry) {
  const result = reel(dir, "check", entry);
  if (!result.ok && !result.problems) return [`${result.error?.code}: ${result.error?.message}`];
  return result.problems.map((p) => `${p.severity} ${p.code} frames ${p.frames?.join?.("-") ?? ""} ${p.message}`);
}

const folders = readdirSync(ROOT)
  .filter((name) => !name.startsWith(".") && !["node_modules", "scripts", "out"].includes(name))
  .filter((name) => statSync(join(ROOT, name)).isDirectory())
  .filter((name) => !only.length || only.includes(name));
let failed = false;
for (const name of folders) {
  const dir = join(ROOT, name);
  const entry = ENTRIES.find((e) => existsSync(join(dir, e)));
  if (!entry) continue;
  const runs = [["en", dir]];
  const source = readFileSync(join(dir, entry), "utf8");
  let copy;
  if (/lang: "en"/.test(source)) {
    copy = mkdtempSync(join(tmpdir(), `reel-example-${name}-`));
    cpSync(dir, copy, { recursive: true, filter: (src) => !/[/\\](?:out|\.reel)(?:[/\\]|$)/.test(src.slice(dir.length)) });
    writeFileSync(join(copy, entry), source.replace(/lang: "en"/, 'lang: "vi"'));
    runs.push(["vi", copy]);
  }
  for (const [lang, at] of runs) {
    const problems = check(at, entry);
    if (problems.length) failed = true;
    console.log(`${problems.length ? "FAIL" : "ok  "} ${name} (${lang}): ${problems.length ? `${problems.length} problems` : "no problems"}`);
    for (const p of problems) console.log(`       ${p}`);
  }
  if (copy) rmSync(copy, { recursive: true, force: true });
  if (render) {
    mkdirSync(join(ROOT, "out"), { recursive: true });
    const result = reel(dir, "render", entry, "-o", join(ROOT, "out", `${name}.mp4`));
    if (!result.ok) failed = true;
    console.log(`${result.ok ? "ok  " : "FAIL"} ${name}: render ${result.ok ? `out/${name}.mp4` : `${result.error?.code}: ${result.error?.message}`}`);
  }
}
if (!folders.length) console.log("no examples to check");
process.exit(failed ? 1 : 0);
