const fs = require("node:fs")
const path = require("node:path")
const { execFileSync } = require("node:child_process")

const read = file => fs.readFileSync(file, "utf8")
const base = file => fs.readFileSync(file).toString("base64")
const output = process.argv[2] || "dist/墨行.html"
fs.mkdirSync(path.dirname(output), { recursive: true })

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
    page = page.replace("@" + file + "@", base(font))
  }
} finally {
  fs.rmSync(temp, { recursive: true })
}

for (const key of ["cover", "field", "cast", "night", "town", "burst"]) {
  const file = key === "burst" ? key : "sky" + key
  page = page.replace("@" + key + "@", base("assets/" + file + ".webp"))
}
for (const file of images) {
  const key = file.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
  page = page.replace("@" + key + "@", base("assets/" + file + ".webp"))
}
const copyright = read("assets/fonts/OFLz.txt").split("\n")[0]
const license = read("assets/fonts/OFL.txt").replaceAll("--", "—")
page = page.replace("<!--LICENSE-->", () => "<!--\n" + copyright + "\n" + license + "\n-->")

const flows = { flowCourt: base("assets/motion-art/court.webp") }
const flowCells = []
for (let k = 0; k < 21; k++) {
  const prefix = "assets/motion-art/flow" + k
  flows["flow" + k] = base(prefix + ".webp")
  flowCells.push(JSON.parse(read(prefix + "-bounds.json")).bounds)
}
page = page.replace("/*MOTION*/", () =>
  "Object.assign(assets," + JSON.stringify(flows) + ");\nconst flowFrames=" + JSON.stringify(flowCells) + ";")
fs.writeFileSync(output, page)
console.log(output)
