import { build, transform } from "esbuild";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
const dir = "node_modules/animal-island-ui/dist/";
const read = (f) => fs.readFileSync(f, "utf8");
const encode = (f, type) =>
  "data:" + type + ";base64," + fs.readFileSync(f).toString("base64");
const miniTool = process.argv.includes("--minitool");
const output = "dist-minitool";
const tracks = ["Carefree", "Riley", "Lemon"];
const images = Object.keys(JSON.parse(read("assets/sources.json")))
  .map((name) => name + ".png")
  .concat("logo.png", "bg.jpg", "poster.jpg");
const imgs = images.map((name) =>
  miniTool ? "./assets/" + name : encode("assets/" + name, name.endsWith(".png") ? "image/png" : "image/jpeg"),
);
const music = tracks.map((name) =>
  miniTool ? "./assets/" + name + ".m4a" : encode("assets/" + name + ".mp3", "audio/mpeg"),
);
const allLibraryStyles = read(dir + "index.css");
const library = miniTool
  ? allLibraryStyles.replace(/@font-face\s*\{[^}]*\}/gi, "")
  : allLibraryStyles
      .replace(/@font-face\s*\{[^}]*noto-sans-sc[^}]*\}/gi, "")
      .replace(
        /"files\/(.+?\.woff2)"/g,
        (_, f) => '"' + encode(dir + "files/" + f, "font/woff2") + '"',
      );
const css = read("src/game.css")
  .replace("url(bg.jpg)", miniTool ? "url(./assets/bg.jpg)" : "var(--island)")
  .replace("mobile.jpg", miniTool ? "./assets/mobile.jpg" : encode("assets/mobile.jpg", "image/jpeg"));
const js = (
  await build({
    entryPoints: ["src/app.jsx"],
    bundle: true,
    write: false,
    minify: true,
    jsx: "automatic",
    define: {
      "process.env.NODE_ENV": '"production"',
      __MINITOOL__: String(miniTool),
    },
    target: miniTool ? ["chrome61", "es2017"] : "es2021",
  })
).outputFiles[0].text;
const licenses = [
  "animal-island-ui",
  "react",
  "react-dom",
  "lucide-react",
  "naive-icons",
]
  .map((pkg) => {
    const f = "node_modules/" + pkg + "/LICENSE";
    return fs.existsSync(f) ? pkg + "\n" + read(f) : "";
  })
  .join("\n");
const declarations = `const musicFiles=${JSON.stringify(music)};const art=${JSON.stringify(imgs)};`;
const head = `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#6cd2e7"><title>钱途 · 20年现金流人生</title>`;
if (miniTool) {
  fs.mkdirSync(output + "/assets", { recursive: true });
  for (const name of [...images, "mobile.jpg"]) {
    const src = "assets/" + name;
    const dest = output + "/assets/" + name;
    if (name === "logo.png") {
      execFileSync("sips", ["-Z", "760", src, "--out", dest]);
    } else if (name.endsWith(".jpg")) {
      execFileSync("sips", ["-Z", "1440", "-s", "formatOptions", "75", src, "--out", dest]);
    } else {
      fs.copyFileSync(src, dest);
    }
  }
  for (const name of tracks) {
    const dest = output + "/assets/" + name + ".m4a";
    if (process.env.QIANTU_AAC_DIRECTORY) {
      fs.copyFileSync(process.env.QIANTU_AAC_DIRECTORY + "/" + name + ".m4a", dest);
    } else {
      execFileSync("afconvert", ["assets/" + name + ".mp3", "-o", dest, "-f", "m4af", "-d", "aac", "-b", "48000", "-c", "1"]);
    }
  }
  const { code: style } = await transform(library + "\n" + css, {
    loader: "css", target: ["chrome61", "safari18"], minify: true,
  });
  fs.writeFileSync(output + "/style.css", style);
  const compatibility = read("src/minitool-compat.js");
  fs.writeFileSync(output + "/app.js", declarations + "\n" + compatibility + "\n" + js);
  fs.writeFileSync(output + "/index.html", `${head}
<link rel="icon" href="${imgs[18]}">
<style>
  body{margin:0;background:#90dcec;color:#634627;font-family:system-ui,sans-serif}
  .boot{box-sizing:border-box;min-height:100vh;display:flex;justify-content:center;align-items:center;text-align:center;padding:20px}
  .boot h1{font-size:clamp(2rem,8vw,4rem);margin:0}
  .boot p{margin:10px 0}
</style>
<link rel="stylesheet" href="./style.css">
<script defer src="./app.js"></script>
</head><body><div id="root"><main class="boot"><div><h1>钱途</h1><p>20 年现金流人生</p><p role="status">正在准备游戏…</p><noscript>请开启 JavaScript 后重新打开。</noscript></div></main></div><!--
${licenses}--></body></html>`);
} else {
  fs.writeFileSync(
    "index.html",
    `${head}<link rel="icon" href="${imgs[18]}"><style>${library}
${css}</style></head><body><div id="root"></div><script>${declarations}document.documentElement.style.setProperty('--island','url('+art[21]+')');
${js.replace(/<\/script/gi, "<\\/script")}</script><!--
${licenses}--></body></html>`,
  );
}
if (process.argv.includes("--serve"))
  http
    .createServer((req, res) => {
      res.setHeader("Content-Type", "text/html;charset=utf-8");
      res.end(fs.readFileSync("index.html"));
    })
    .listen(4173, "127.0.0.1");
