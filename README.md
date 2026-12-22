# 墨行

水墨风格的 Canvas 2D 离线游戏。构建后用 Chrome 打开 [dist/墨行.html](dist/墨行.html)，点击「踏入江湖」进入云津港。页面已内嵌脚本、样式、字体和图集，无需启动服务器。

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

修改源码后重新运行 `npm run check` 和 `npm run build`，再刷新游戏。用 `npm run build:preview` 生成单独的 `dist/墨行·统一画质预览.html`，保留现有正式版。两个命令共用构建脚本。构建只写入项目内的 `dist/`，不会更新下载目录。

存档使用浏览器的 localStorage。更换本地文件路径或浏览器配置后，旧存档可能不可见。继续旧进度时请保留原文件路径和 Chrome 用户配置。

## 修改入口

| 目录 | 内容 |
| --- | --- |
| [src](src/) | 页面模板、样式和游戏逻辑。主循环在 game.js，云津港在 port.js，启动入口在 init.js |
| [assets](assets/) | 正式 WebP 图片、fonts 下的字体与许可、motion-art 下的动画及帧坐标。legacy-art 仅供追溯 |
| [scripts/build.js](scripts/build.js) | 脚本顺序和图片清单。新增运行时文件需在此登记 |
| [scripts](scripts/) | 构建、地图切片和图集工具。legacy 下的历史试制脚本依赖旧工作目录中的素材，不参与构建 |
| [docs](docs/) | 开发流程、地图设计、美术规范与验收要求 |

`npm run art:normalize` 会改写 Git 已跟踪的透明 WebP 素材，仅在处理图集时运行。

## 开发约定

从本地 `main` 创建任务分支，按[开发工作流](docs/开发工作流.md)检查改动。迁移前最后一个游戏版本为 `0ea0b8b`，旧主线保存在 `archive/previous-main`。构建产物、依赖和视频不提交。

- [美术资源生产规范 v2](docs/美术资源生产规范-v2.md)和[资源验收门禁](docs/资源验收门禁.md)规定素材生成、合成和入库要求。
- [大地图分块方案](docs/大地图分块方案-v1.md)说明区域、图层和碰撞边界。
- [历史试制索引](docs/历史试制索引.md)和[动画图集记录](assets/motion-art/动作原画与提示词.md)用于追溯旧方案。
