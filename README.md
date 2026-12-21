# 轻幕 PWA · 网页版

轻幕的“添加到主屏幕”版本。它不经过 IPA 签名，因此**没有 7 天签名过期**；在 iPad 的 Safari 里打开后，分享 → 添加到主屏幕，就会像独立 App 一样全屏启动。

- 前端：GitHub Pages（静态 HTML/CSS/JS，无构建步骤）
- 后端：`backend/main.ts`，部署在 Deno Deploy 免费套餐作为 heat/search API 同源代理
- 数据：49 个内置片源来自 Android 1.3.4 的 `SourceImport.SOURCES`

## 限制

PWA 与原生 iOS App 的收藏、历史、播放进度互不相通。网页版暂不支持原生离线下载、直播、投屏、自定义片源后端。
浏览器能直接播放的格式受 Safari 的 `video` 元素影响（HLS 可原生播放，MP4/WebM 依线路而定）。
仅聚合公开目录，不提供视频内容。请仅访问和播放你有权观看的内容。

## 本地开发

```bash
deno run --allow-net --allow-read backend/main.ts
# 另开终端：在仓库根目录运行静态服务器（例如 python3 -m http.server 8791）
```

本地 `config.js` 自动把 API 指向 `http://127.0.0.1:8790`。

## 上线

1. GitHub Pages 发布根目录：`bash` 或 GitHub 设置 → Pages → Deploy from a branch → `main` / root。
2. `deno deploy` 或 `deployctl deploy backend/main.ts` 部署到对应的 `https://lightscreen-pwa-api.deno.dev`。
3. 更新 `config.js` 的线上 apiBase。
4. Safari 打开 GitHub Pages URL → 分享 → 添加到主屏幕。

## 功能

- 豆瓣/B站国内热榜，分类筛选、海报网格
- 多片源启用/关闭，并发热门片名搜索（6 个/批）
- 详情集数/线路解析
- Safari 原生播放（HLS/MP4），保存观看进度与历史、收藏
- SRT → VTT 转换，VTT 字幕轨，按影片+集保存本地字幕
- 离线缓存 App 壳（断网仍可打开界面；接口数据需联网）
