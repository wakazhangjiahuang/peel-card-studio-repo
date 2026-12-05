# Peel Card Studio · 写实纸艺撕卡 & 翻页礼书仓库

零构建、零外部 CDN 依赖的静态互动卡片仓库，可直接托管在 **GitHub Pages**（或腾讯云 EdgeOne Pages / Cloudflare Pages）。

## 目录结构

- `index.html`：对外独立展示页（严格 9:16 无边框纯享舞台，自动解析 `?id=` 或 `?d=`）
- `studio.html`：创作后端界面（实时 9:16 预览 + 撕纸/礼书双形态 + 主题/文字/DIY 传图 + 二维码海报与 JSON 导出）
- `core/engine.js`：共享写实纸艺渲染引擎（300gsm 棉纸肌理、锯齿纤维撕裂、3D 翻卷纸瓣、精装礼书翻页、Web Audio 拟物音效）
- `core/codec.js`：双轨路由（`?id=` 读取 `cards/*.json`，`?d=` 解码 UTF-8 Base64URL）
- `core/qr.js`：纯 JS 标准二维码生成器（ISO/IEC 18004 Level M，零外链 CDN）
- `cards/`：仓库静态卡片 JSON 目录，新增文件即可获得极短独立链接
- `.github/workflows/pages.yml`：GitHub Pages 自动部署工作流

## 3 分钟部署到 GitHub Pages

1. 在 GitHub 新建公开仓库（例如 `peel-card-studio`），将本压缩包解压后的全部文件上传/推送至 `main` 分支。
2. 进入仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 等待约 30 秒部署完成，获得两个独立入口：
   - 对外独立卡片页：`https://<你的用户名>.github.io/<仓库名>/`
   - 创作后端工坊：`https://<你的用户名>.github.io/<仓库名>/studio.html`

## 双轨发布方式（何时用 `?d=` vs `?id=`）

- **轨道 A（即时链接 `?d=...`）**：适合内置主题 + 自定义祝福语，无需提交仓库，在 `studio.html` 点击复制链接或生成海报即可分享。
- **轨道 B（静态短链 `?id=slug`）**：适合包含 **DIY 上传图片** 或需要极简二维码的场景。在 `studio.html` 点击导出 `<slug>.json` 上传到仓库 `cards/` 目录，链接即变为 `https://<你的域名>/?id=<slug>`。

## 微信真机打开避坑

- 切勿将网页再套一层第三方免费 PHP 中转站（易触发微信外链拦截）。
- 如发现 `github.io` 在部分国内网络加载较慢，可直接将同一份 GitHub 仓库绑定到 **腾讯云 EdgeOne Pages** 并挂载已备案域名，即可在微信内秒开。
