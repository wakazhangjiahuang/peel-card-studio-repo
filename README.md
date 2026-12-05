# Peel Card Studio · 写实纸艺撕卡与翻页礼书

[打开创作工坊](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html) · [打开独立卡片页](https://wakazhangjiahuang.github.io/peel-card-studio-repo/)

创作工坊支持撕纸和礼书两种形态。编辑主题、纸张、祝福语或封面后，可以实时预览、下载 JSON、在新窗口重新导入，或通过独立页面分享成卡。页面可通过 GitHub Pages 直接运行。

## 仓库卡片

| 档案 | 编辑直达 | 独立展示 | 原始配置 |
| --- | --- | --- | --- |
| 默认 · 火龙果撕纸卡 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=default) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=default) | [default.json](cards/default.json) |
| 圣诞 · 黄金梨撕纸卡 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=christmas-pear) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=christmas-pear) | [christmas-pear.json](cards/christmas-pear.json) |
| 精装 · 翻页礼书卡 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=birthday-book) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=birthday-book) | [birthday-book.json](cards/birthday-book.json) |

进入工坊的「形态」，可查看仓库卡片、载入编辑、打开独立页或下载对应原稿。在「发布」导入卡片 JSON，可以恢复编辑态并继续修改。

## 发布当前草稿

- **即时链接 `?d=...`**适用于内置主题和自定义文字。使用「打开独立预览页」检查当前草稿，再复制即时链接。
- **仓库短链 `?id=短名`**适用于自定义封面图片和需要较短的二维码链接。下载当前草稿 JSON，将其保存到 `cards/<短名>.json`，并在 [卡片索引](cards/index.json) 登记同一 ID。已有卡片更新时沿用原 ID。推送并部署后，独立页读取已发布的 JSON。
- 海报可从即时链接或仓库短链生成。长文案使用仓库短链生成二维码。使用仓库短链前，先打开该链接核对已发布的卡片。

分享至微信时可直接使用独立页。需要自定义域名时，可将同一静态仓库接入 EdgeOne Pages 或 Cloudflare Pages，并在目标手机上确认访问效果。

## 维护入口

- [工坊界面](studio.html)及[独立页](index.html)使用同一套[纸艺引擎](core/engine.js)。
- [卡片索引](cards/index.json)决定工坊列表。每条索引的 `id` 对应 `cards/<id>.json`。
- [链接与 JSON 读取](core/codec.js)支持仓库短链和即时链接。[二维码模块](core/qr.js)负责海报中的二维码。
- 在仓库根目录运行 `python3 -m http.server 8000`，访问 `http://127.0.0.1:8000/studio.html` 可在提交前复核。GitHub Pages 发布由 [部署工作流](.github/workflows/pages.yml)处理。
