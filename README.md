# WorkEnder · agwolf.top

WorkEnder 的小站，纯静态 HTML / CSS，托管在 GitHub Pages，自定义域名为 [agwolf.top](https://agwolf.top)。

- 布局参考 [Legacy Update](https://legacyupdate.net/)：左侧边栏导航 + 右侧主内容
- 银狼（Silver Wolf，《崩坏：星穹铁道》）主题，首页一张头图

## 目录结构

```
.
├── index.html            首页
├── posts.html            文章列表
├── games.html            游戏列表
├── 404.html              404 页面（GitHub Pages 自动使用）
├── style.css             全站样式
├── CNAME                 自定义域名
├── favicon.ico           浏览器标签页图标
├── image/
│   └── banner.webp       银狼头图（也是分享图 og:image）
├── games/
│   ├── minesweeper.html  扫雷（16 × 30 · 99 雷）
│   ├── minesweeper.css   扫雷样式
│   └── minesweeper.js    扫雷逻辑
└── posts/
    └── epilogue-ch1.html 文章：Epilogue Chap.1 旅程的开始
```

## 如何添加新文章

1. 复制 `posts/epilogue-ch1.html` 为 `posts/你的文章.html`，修改标题和正文（文章页在 `posts/` 下，样式和图标路径用 `../` 开头）。
2. 在 `posts.html` 的文章列表里复制整个 `<li>` 块，修改日期、标题链接和简介。
3. 如需在首页展示，在 `index.html` 的「最新文章」里同样加一条。
4. 推送到 `main` 分支，GitHub Pages 会自动更新。

## 本地预览

直接双击 `index.html`，或在该目录运行：

```bash
python -m http.server 8000
# 然后访问 http://localhost:8000
```

## 部署

站点从 `main` 分支根目录直接发布，`CNAME` 为 `agwolf.top`。

```bash
git add .
git commit -m "更新"
git push origin main
```

## 图片版权

站点中的银狼图片来自公开图片搜索，版权归米哈游（miHoYo）/ HoYoverse 所有，仅作个人非商业展示。如需更换，直接替换 `image/banner.webp` 即可。
