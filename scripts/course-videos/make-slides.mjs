// Makes one 1280x720 PNG slide per scene of a course welcome video, from the
// script tables in docs/course-videos/<name>.md (heading in column 2, spoken words
// in column 3). The words are on the slide so the video works without sound.
// Usage: node scripts/course-videos/make-slides.mjs <script.md> <outDir> <program title en> <program title fr>
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [, , mdPath, outDir, titleEn, titleFr] = process.argv;
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const logo = fs.readFileSync(path.resolve("public/zebron-favicon.svg"), "utf8");
const md = fs.readFileSync(mdPath, "utf8").replace(/\r/g, "");

function tables() {
  const out = [];
  let lang = null;
  for (const line of md.split("\n")) {
    if (/^## English/.test(line)) lang = "en";
    if (/^## Version fran/.test(line)) lang = "fr";
    const m = line.match(/^\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/);
    if (lang && m) out.push({ lang, n: Number(m[1]), heading: m[2], words: m[3] });
  }
  return out;
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
fs.mkdirSync(outDir, { recursive: true });
for (const s of tables()) {
  const program = s.lang === "fr" ? titleFr : titleEn;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:1280px;height:720px;overflow:hidden}
  body{background:#0f5e4f;color:#fff;font-family:"Segoe UI",Arial,sans-serif;display:flex;flex-direction:column}
  .top{display:flex;align-items:center;gap:16px;padding:36px 56px 0}
  .top svg{width:56px;height:56px}
  .top span{font-size:24px;opacity:.85}
  .mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 56px}
  h1{font-size:60px;font-weight:600;margin:0 0 28px;line-height:1.15}
  p{font-size:30px;line-height:1.5;margin:0;max-width:1120px;color:#d9f2ea}
  .bar{height:10px;background:#f2b705}
  .foot{padding:14px 56px;font-size:18px;color:#bfe3d8;display:flex;justify-content:space-between}
  </style></head><body>
  <div class="top">${logo}<span>${esc(program)}</span></div>
  <div class="mid"><h1>${esc(s.heading)}</h1><p>${esc(s.words)}</p></div>
  <div class="foot"><span>zebron.org</span><span>${s.n} / 7</span></div>
  <div class="bar"></div></body></html>`;
  const base = path.resolve(outDir, `${s.lang}-${String(s.n).padStart(2, "0")}`);
  fs.writeFileSync(base + ".html", html);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1280,720", `--screenshot=${base}.png`, "file:///" + (base + ".html").replace(/\\/g, "/")], { stdio: "ignore" });
  fs.unlinkSync(base + ".html");
  console.log(path.basename(base) + ".png");
}
