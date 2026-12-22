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
  "game.js", "tasks.js", "roads.js",
  "port.js", "ground.js", "martial.js", "guild.js", "air-contracts.js",
  "air-voyage.js", "outposts.js", "inn.js", "elixirs.js", "herbs.js",
  "summit-layout.js", "trails.js", "summit-chart.js", "summit-art.js", "waypoints.js",
  "waypoint-map.js", "peak-arts.js", "peak-duel.js", "peak-artwork.js", "peak-motion.js",
  "peak-effects.js", "peak-ritual.js", "peak-stage.js", "peak-book.js", "garage.js",
  "cinema.js", "journey.js", "patterns.js", "keepsakes.js", "masters.js",
  "spectacle.js", "guild-art.js", "foundry-map.js", "foundry.js", "foundry-puzzles.js",
  "foundry-combat.js", "foundry-art.js", "foundry-rune-art.js", "foundry-chart.js", "init.js",
]
const images = [
  "port", "villagers", "runner", "planes", "river",
  "boat", "realm", "bamboo", "pass", "lantern",
  "extras", "elite", "depot", "apron", "kungfu",
  "firebird", "whitetiger", "tide", "bestiary", "peaks",
  "herbwalk", "herbcrawl", "crawlbeast", "kungstrike", "crags",
  "soil", "wildprops", "shancloud", "jadeWall", "redWall",
  "snowWall", "rocksFall", "verges", "paving", "celestial",
  "bizprops", "workshop", "tianCloud", "tianPalaces", "tianBeasts",
  "tianFlap", "starDeck", "wingFlight", "shopWares", "teaSky",
  "ironSky", "mountsoul0", "mountsoul1", "mountsoul2", "mountpounce0",
  "mountpounce1", "mountpounce2", "mountzen", "mountgaze", "mountblow",
  "mountcasket", "mountaltar", "mountrelic0", "mountrelic1", "zone-yunjin-central",
  "zone-yunjin-north", "zone-yunjin-market", "zone-yunjin-dock", "zone-yunjin-south",
]

// 只设置低成本的默认抗锯齿。高质量采样只在静态缓存生成时使用，避免主循环每帧放大整张背景。
const qualityBootstrap=`(()=>{if(HTMLCanvasElement.prototype.__moxingQuality)return;const originalGetContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){const context=originalGetContext.call(this,type,...args);if(type==='2d'&&context){context.imageSmoothingEnabled=true;context.imageSmoothingQuality='medium'}return context};Object.defineProperty(HTMLCanvasElement.prototype,'__moxingQuality',{value:true});})();\n`;
let page = read("src/index.html")
  .replace("/*GUILD-STYLE*/", () => read("src/guild.css"))
  .replace("/*GAME*/", () => qualityBootstrap + scripts.map(file => read("src/" + file)).join("\n"))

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

let coverURL
for (const key of ["cover", "field", "cast", "night", "town", "burst"]) {
  const file = key === "burst" ? key : "sky" + key
  const url = resource("assets/" + file + ".webp")
  if (key === "cover") coverURL = url
  page = page.replace("@" + key + "@", url)
}
for (const file of images) {
  const key = file.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
  page = page.replace("@" + key + "@", resource("assets/" + file + ".webp"))
}
const copyright = read("assets/fonts/OFLz.txt").split("\n")[0]
const license = read("assets/fonts/OFL.txt").replaceAll("--", "—")
page = page.replace("<!--LICENSE-->", () => "<!--\n" + copyright + "\n" + license + "\n-->")

const flows = { flowCourt: resource("assets/motion-art/court.webp") }
const flowCells = []
for (let k = 0; k < 21; k++) {
  const prefix = "assets/motion-art/flow" + k
  flows["flow" + k] = resource(prefix + ".webp")
  flowCells.push(JSON.parse(read(prefix + "-bounds.json")).bounds)
}
page = page.replace("/*MOTION*/", () =>
  "Object.assign(assets," + JSON.stringify(flows) + ");\nconst flowFrames=" + JSON.stringify(flowCells) + ";")
if (web) {
  page = page.replace(/<style>([\s\S]*?)<\/style>/, (_, css) =>
    '<link rel="stylesheet" href="' + emit("game.css", css) + '">')
  page = page.replace(/<script>([\s\S]*?)<\/script>/, (_, js) => {
    new (require("node:vm").Script)(js)
    if (/@[a-zA-Z0-9]+@/.test(js)) throw new Error("游戏资源未完整替换")
    const url = emit("game.js", js)
    return '<script src="' + url + '" onerror="loadFailed()"></script>'
  })
  page = page.replace("<body>", () => "<body>" + read("src/loading.html").replace("@cover@", coverURL))
}
fs.writeFileSync(output, page)
console.log(output)
