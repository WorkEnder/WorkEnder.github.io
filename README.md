# agwolf.top — 小夜的小站

小夜的个人主页与博客，纯静态站点，托管在 GitHub Pages，自定义域名为 [agwolf.top](https://agwolf.top)。

- 视觉风格参考 [Legacy Update](https://legacyupdate.net/) 的经典 Windows Update 界面
- 配色与主视觉为银狼（Silver Wolf，《崩坏：星穹铁道》）主题
- 支持亮色 / 暗色主题（自动跟随系统，可手动切换），适配手机
- 纯 HTML / CSS / JS，无需构建工具

## 目录结构

```
.
├── index.html              首页
├── posts.html              文章列表
├── about.html              关于
├── 404.html                404 页面（GitHub Pages 自动使用）
├── style.css               全站样式
├── script.js               主题切换、移动端菜单、代码复制
├── CNAME                   自定义域名
├── image/
│   ├── banner.webp         1200×630 分享横幅（og:image）
│   ├── favicon.svg         像素风狼头图标
│   ├── hero-sw.webp        首页主视觉
│   ├── avatar.webp         头像
│   ├── about-sw.webp       关于页竖图
│   └── keyart.webp         银狼主视觉
└── posts/
    ├── c-templates.html    文章：常用的C语言模板
    └── site-rebuild.html   文章：agwolf.top 上线：银狼主题重构记录
```

## 如何添加新文章

1. 复制 `posts/site-rebuild.html` 为 `posts/你的文章.html`，修改标题、正文和链接（注意文章页在 `posts/` 下，资源路径要用 `../` 开头）。
2. 在 `posts.html` 的文章列表里复制一整个 `<article class="post-item">` 块，修改日期、标题链接、简介和标签。
3. 如需在首页展示，在 `index.html` 的「最新文章」里同样加一条。
4. 推送到 `main` 分支，GitHub Pages 会自动更新。

## 本地预览

直接双击 `index.html` 即可预览（部分浏览器对本地 `file://` 下的字体/脚本无影响）。
或者在该目录运行：

```bash
python -m http.server 8000
# 然后访问 http://localhost:8000
```

## 部署

站点通过 GitHub Pages 从 `main` 分支根目录直接发布，`CNAME` 为 `agwolf.top`。

```bash
git add .
git commit -m "重构：银狼主题 + 复古 Windows Update 风格"
git push origin main
```

## 图片版权说明

站点中的银狼图片来自公开图片搜索（百度图片），版权归米哈游（miHoYo）/ HoYoverse 所有，仅作个人非商业展示用途。如果你介意，可以直接替换 `image/` 下的同名图片文件。
