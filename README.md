# 墨行

[直接在线玩《墨行》](https://andy-mc-888.github.io/moxing/) · 推荐使用电脑、键盘和鼠标。

## 在线发布

推送到 `main` 后，[GitHub Actions](https://github.com/andy-mc-888/moxing/actions/workflows/pages.yml) 自动检查脚本、构建并发布到 GitHub Pages。构建失败时保留上一个已发布版本。开发分支的推送不会更新线上游戏。

本地运行 `npm run build:web`，再运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/web`，打开 [本地预览](http://127.0.0.1:8000/)。网页与离线版共用游戏源码。在线版按文件内容生成资源名，首次进入需要加载全部游戏图片，后续可复用浏览器缓存。存档保存在当前浏览器，在线和离线进度独立。

## 离线游戏

运行 `npm run build` 后用 Chrome 打开 [dist/墨行.html](dist/墨行.html)，点击「踏入江湖」进入云津港。页面已内嵌脚本、样式、字体和图集，无需启动服务器。

## 在 macOS 上开发

使用 Node.js 22、npm 和 Python 3.9 或更高版本。在仓库根目录首次运行以下命令。

```sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm run check
npm run build
open -a "Google Chrome" dist/墨行.html
```

修改源码后重新运行 `npm run check` 和 `npm run build`，再刷新游戏。构建只写入项目内的 `dist/`。

存档使用浏览器的 localStorage。更换本地文件路径或浏览器配置后，旧存档可能不可见。继续旧进度时请保留原文件路径和 Chrome 用户配置。

## 修改入口

| 目录 | 内容 |
| --- | --- |
| [src](src/) | 页面模板、样式和游戏逻辑。主循环在 game.js，云津港在 port.js，启动入口在 init.js |
| [assets](assets/) | 正式 WebP 图片、fonts 下的字体与许可、motion-art 下的动画及帧坐标。legacy-art 仅供追溯 |
| [scripts/build.js](scripts/build.js) | 脚本顺序和图片清单。新增运行时文件需在此登记 |
| [docs](docs/) | [版本来源与美术基准](docs/美术基准.md) |
