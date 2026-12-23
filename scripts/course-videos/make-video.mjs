// Builds a narrated course video from a script table (docs/course-videos/*.md)
// and the slides made by make-slides.mjs: one AI voice clip per scene
// (Microsoft neural voices through msedge-tts), each slide held for its clip,
// joined into one 720p MP4.
//
// The two tools are not project dependencies. Install them once in a scratch
// folder and pass that folder as --tools:
//   npm i msedge-tts ffmpeg-static        (in the scratch folder)
//   node scripts/course-videos/make-video.mjs <script.md> <slidesDir> <lang en|fr> <out.mp4> --tools <folder>
// Add --each to get one video per scene instead of one joined video; put {n} in
// the output name for the scene number (course introductions).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const each = process.argv.includes("--each");
const args = process.argv.slice(2).filter((a) => a !== "--each");
const ti = args.indexOf("--tools");
if (ti < 0 || args.length < 6) {
  console.error("usage: make-video.mjs <script.md> <slidesDir> <en|fr> <out.mp4> --tools <folder> [--each]");
  process.exit(1);
}
const tools = path.resolve(args[ti + 1]);
const [mdPath, slidesDir, lang, outFile] = args.filter((_, i) => i !== ti && i !== ti + 1);
const req = createRequire(path.join(tools, "package.json"));
const ffmpeg = req("ffmpeg-static");
const { MsEdgeTTS, OUTPUT_FORMAT } = await import(pathToFileURL(req.resolve("msedge-tts")).href);

const VOICES = { en: "en-US-JennyNeural", fr: "fr-FR-DeniseNeural" };
const PAUSE = 0.7; // seconds of silence after each scene

const scenes = [];
let current = null;
for (const line of fs.readFileSync(mdPath, "utf8").split(/\r?\n/)) {
  if (/^## English/.test(line)) current = "en";
  if (/^## Version fran/.test(line)) current = "fr";
  const m = line.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/);
  if (current === lang && m) scenes.push({ n: Number(m[1]), words: m[3] });
}
if (each && !outFile.includes("{n}")) throw new Error("--each needs {n} in the output name");
if (!scenes.length) throw new Error(`No ${lang} scenes in ${mdPath}`);

const work = fs.mkdtempSync(path.join(os.tmpdir(), "zebron-video-"));
const run = (a) => execFileSync(ffmpeg, ["-y", "-loglevel", "error", ...a], { stdio: "inherit" });
const parts = [];
for (const s of scenes) {
  const id = String(s.n).padStart(2, "0");
  const slide = path.resolve(slidesDir, `${lang}-${id}.png`);
  if (!fs.existsSync(slide)) throw new Error(`Missing slide ${slide}`);
  const dir = path.join(work, id);
  fs.mkdirSync(dir);
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICES[lang], OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  const { audioFilePath } = await tts.toFile(dir, s.words);
  tts.close();
  const part = path.join(work, `${id}.mp4`);
  run(["-loop", "1", "-framerate", "25", "-i", slide, "-i", audioFilePath,
    "-af", `apad=pad_dur=${PAUSE}`, "-c:v", "libx264", "-tune", "stillimage", "-pix_fmt", "yuv420p",
    "-vf", "scale=1280:720", "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-shortest", part]);
  parts.push(part);
  console.log(`scene ${s.n} done`);
}
const join = (files, out) => {
  const list = path.join(work, "list.txt");
  fs.writeFileSync(list, files.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));
  run(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", "-movflags", "+faststart", path.resolve(out)]);
  console.log(`wrote ${out}`);
};
if (each) scenes.forEach((s, i) => join([parts[i]], outFile.replace("{n}", s.n)));
else join(parts, outFile);
fs.rmSync(work, { recursive: true, force: true });
