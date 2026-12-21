# 轻幕 PWA · 网页版

轻幕的“添加到主屏幕”版本。它不经过 IPA 签名，因此**没有 7 天签名过期**；在 iPad 的 Safari 里打开后，分享 → 添加到主屏幕，就会像独立 App 一样全屏启动。

- **立即使用：** https://lightscreen-pwa.vercel.app/ （Vercel Production）
- **GitHub Pages：** https://bzggv5.github.io/LightScreen-PWA/
- 前端：GitHub Pages 静态 HTML/CSS/JS，无构建步骤
- 后端：Vercel Node Function（`api/index.ts` 自包含单文件），同源 `/api/rank`、`/api/search`、`/api/detail`、`/api/image`
- GitHub main 更新后，Vercel 自动从 main 重新部署生产版本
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

1. GitHub Pages：Deploy from a branch → `main` / root。
2. Vercel：项目 `lightscreen-pwa` 已连接 GitHub `bzggv5/LightScreen-PWA` main 分支，push 后自动生产部署。
3. `config.js` 线上 apiBase 为 `https://lightscreen-pwa.vercel.app`。
4. Safari 打开上面的 HTTPS 地址 → 分享 → 添加到主屏幕。

>`api/index.ts` 是给 Vercel 的**自包含单文件**：包含共享 handler、49 源数据和 Node 适配器。
>改动 `backend/main.ts` 或 `sources.json` 后，需要把它们同步进 `api/index.ts`（不能用外部 `.ts` import：Vercel 打包会漏掉）。

## 功能

- 豆瓣/B站国内热榜，分类筛选、海报网格
- 多片源启用/关闭，并发热门片名搜索（每批最多 10 个，后端单次上限 12）
- 详情集数/线路解析
- Safari 原生播放（HLS/MP4），保存观看进度与历史、收藏
- SRT → VTT 转换，VTT 字幕轨，按影片+集保存本地字幕
- 离线缓存 App 壳（断网仍可打开界面；接口数据需联网）
