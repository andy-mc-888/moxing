# 墨行的交付约定

每轮修改结束时，游戏要能打开、能玩、能发布。直接在 `main` 提交并推送到 `origin/main`。不用 PR，不写单元测试。

1. 开始时核对 `git status -sb`、远端进度和个人账号。保留并行工作，只暂存本次要公开的文件。设计草稿、临时成品和个人资料留在本机。
2. 按功能提交。在本机运行 `npm run release:check`，用 Chrome 试玩离线版和网页版。涉及画面或操作时，实际查看改动的场景。失败先修复再推送。
3. 用普通推送更新主线，保留可回退的历史。跟进 GitHub Pages 部署，核对网站的 `revision.txt` 和主线提交一致，打开正式网址确认游戏能玩。交付时给出试玩入口和发布结果。若发布受阻，明确说明上一个可用版本和当前阻碍。

## 新目录的首次构建

使用 Node 22、Python 3 和 Chrome。Chrome 装在其他位置时可设置 `CHROME_PATH`。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm ci --ignore-scripts --no-audit --no-fund
npm run release:check
```

离线版是 `dist/墨行.html`，网页版是 `dist/web/`，两版分别保存进度。GitHub 在每次主线推送后重新打包和发布，保留七天的下载包。解压后可用 `shasum -a 256 -c SHA256SUMS` 核对文件。
