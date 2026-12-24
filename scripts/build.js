const fs = require("node:fs")
const path = require("node:path")
const { execFileSync } = require("node:child_process")

const read = file => fs.readFileSync(file, "utf8")

const { createHash } = require("node:crypto")
const web = process.argv[2] === "--web"
const output = web ? "dist/web/index.html" : process.argv[2] || "dist/墨行.html"
if (web) fs.rmSync("dist/web", { recursive: true, force: true })
fs.mkdirSync(path.dirname(output), { recursive: true })

// 资源与入口同目录，使用相对地址以兼容 GitHub Pages 的项目子路径。
function emit(name, bytes) {
  const { name: stem, ext } = path.parse(name)
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16)
  const filename = stem + "." + hash + ext
  fs.writeFileSync(path.join(path.dirname(output), filename), bytes)
  return "./" + filename
}

function resource(file) {
  const bytes = fs.readFileSync(file)
  if (web) return emit(file, bytes)
  const mime = file.endsWith(".woff2") ? "font/woff2" : "image/webp"
  return "data:" + mime + ";base64," + bytes.toString("base64")
}

// 游戏脚本共享全局作用域，按依赖顺序拼接，最后运行 init.js。
const scripts = [
  "game.js", "kui-audio.js", "cover.js", "ink-renderer.js", "spell-scene.js", "combat-art.js", "interface.js", "figures.js", "shen-gait.js", "tasks.js", "roads.js",
  "port.js", "ground.js", "martial.js", "guild.js", "air-contracts.js",
  "air-voyage.js", "outposts.js", "inn.js", "elixirs.js", "herbs.js",
  "summit-layout.js", "trails.js", "summit-chart.js", "summit-art.js", "waypoints.js",
  "waypoint-map.js", "peak-arts.js", "peak-duel.js", "peak-artwork.js", "peak-motion.js",
  "peak-effects.js", "peak-ritual.js", "peak-stage.js", "peak-book.js", "wind.js", "airframes.js", "plumes.js", "flight-menu.js", "garage.js",
  "cinema.js", "journey.js", "patterns.js", "keepsakes.js", "masters.js",
  "spectacle.js", "guild-art.js", "foundry-map.js", "foundry.js", "foundry-puzzles.js",
  "foundry-combat.js", "foundry-art.js", "foundry-rune-art.js", "foundry-chart.js", "init.js",
]
const images = [
  "port", "river",
  "realm", "bamboo", "pass", "lantern",
  "apron",
  "peaks",
  "crags",
  "soil", "wildprops", "shancloud", "jadeWall", "redWall",
  "snowWall", "rocksFall", "verges", "paving",
  "tianCloud", "tianPalaces",
  "starDeck", "teaSky",
  "ironSky",

  "mountaltar",
]

let page = read("src/index.html")
  .replace("/*MOTION-STYLE*/", () => read("src/interface.css"))
  .replace("/*GUILD-STYLE*/", () => read("src/guild.css") + "\n" + read("src/flight.css"))
  .replace("/*GAME*/", () => scripts.map(file => read("src/" + file)).join("\n"))

const temp = fs.mkdtempSync(path.join(path.dirname(output), ".fonts-"))
try {
  const letters = path.join(temp, "letters.txt")
  fs.writeFileSync(letters, Array.from(new Set(page.match(/[\u3000-\u9fff]/gu))).join(""))
  for (const file of ["ma", "zhi"]) {
    const font = path.join(temp, file + ".woff2")
    execFileSync(".venv/bin/pyftsubset", [
      "assets/fonts/" + file + ".ttf", "--text-file=" + letters,
      "--flavor=woff2", "--output-file=" + font
    ])
    page = page.replace("@" + file + "@", resource(font))
  }
} finally {
  fs.rmSync(temp, { recursive: true })
}

const covers = Object.entries(JSON.parse(read("art/covers/sources.json"))).map(([file, {title}]) => ({
  title, url: resource("assets/covers/" + path.parse(file).name + ".webp")
}))
const copyright = read("assets/fonts/OFLz.txt").split("\n")[0]
const license = read("assets/fonts/OFL.txt").replaceAll("--", "—")
page = page.replace("<!--LICENSE-->", () => "<!--\n" + copyright + "\n" + license + "\n-->")

// 同一份 Three.js 模块、着色器和许可证打进两种成品。单文件版离线打开不需要请求 CDN。
const lights = require("esbuild").buildSync({
  entryPoints:["src/light/renderer.mjs"], bundle:true, write:false, format:"iife", globalName:"InkTheatre",
  platform:"browser", target:"es2020", treeShaking:true, minify:true, legalComments:"inline", loader:{".glsl":"text"},
  banner:{js:"/*!\n"+read("node_modules/three/LICENSE")+"\n*/"}
}).outputFiles[0].text
page = page.replace('"use strict";', () => '"use strict";\n'+lights)
const art = {}
for (const file of fs.readdirSync("assets/actors").filter(file => file.endsWith(".json")).sort()) {
  Object.assign(art, JSON.parse(read("assets/actors/" + file)))
}
// 旧的单步态原稿还可用于美术复查，正式游戏只打包沈砚的双步态。
for (const key of ["shenRun", "shenAway", "shenToward"]) delete art[key]
const files = {field: "skyfield", night: "skynight", town: "skytown", burst: "burst", flowCourt: "motion-art/court"}
for (const name of images) files[name] = name
for (const key of Object.keys(art)) files[key] = "actors/" + key
page = page.replace("/*MOTION*/", () => JSON.stringify(art))
// 四段短音随脚本缓存，单文件和网页版都能在首次按键前解码，不等网络补发击点。
const kuiSounds = ["cast", "first", "second", "last"].map(part =>
  fs.readFileSync("assets/sound/kui-" + part + ".mp3").toString("base64"))
page = page.replace("[/*KUI-SOUNDS*/]", () => JSON.stringify(kuiSounds))
if (web) {
  page = page.replace(/<style>([\s\S]*?)<\/style>/, (_, css) =>
    '<link rel="stylesheet" href="' + emit("game.css", css) + '">')
  page = page.replace(/<script>([\s\S]*?)<\/script>/, (_, js) => {
    new (require("node:vm").Script)(js)
    if (/@[a-zA-Z0-9]+@/.test(js)) throw new Error("游戏资源未完整替换")
    const url = emit("game.js", js)
    return '<script src="' + url + '" onerror="loadFailed()"></script>'
  })
}
// 单文件版让浏览器直接读取内嵌图片。网页版由加载器取一次文件，显示和异步解码共用。
const loading = read("src/loading.html")
  .replace("@count@", Object.keys(files).length + 1)
  .replace("@title@", covers[0].title)
  .replace("@cover@", covers[0].url)
const library = [
  ...covers.slice(1).map(({title,url}) => '<img alt="" data-cover="' + title + '" data-src="' + url + '">'),
  ...Object.entries(files).map(([key, name]) =>
    '<img alt="" decoding="async" data-asset="' + key + '" ' + (web ? "data-file" : "src") + '="' + resource("assets/" + name + ".webp") + '">')
]
page = page.replace("<body>", () => "<body>\n" + loading)
  .replace("<!--LIBRARY-->", () => library.join("\n"))
fs.writeFileSync(output, page)
console.log(output)
