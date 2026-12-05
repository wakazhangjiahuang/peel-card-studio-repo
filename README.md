# Peel Card Studio v2 · 纸艺互动卡片工坊

[打开创作工坊](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html) · [打开默认卡片](https://wakazhangjiahuang.github.io/peel-card-studio-repo/)

在浏览器中制作和分享双面互动卡片。正面支持轮廓撕纸、精装翻页、金属刮卡、火漆信封等 10 种互动形态。背面可以添加第二段祝福。工坊内置 100 款主题、100 款自定义图片风格、6 款底纸和 12 款字体风格，可直接在画布上拖动封面标语、正面祝福、落款和背面祝福。

## 卡片档案

| 档案 | 编辑直达 | 独立展示 | 原稿 |
| --- | --- | --- | --- |
| 默认 · 黄金梨双面撕纸卡 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=default) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=default) | [default.json](cards/default.json) |
| 经典 · 火龙果轮廓撕纸卡 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=dragonfruit) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=dragonfruit) | [dragonfruit.json](cards/dragonfruit.json) |
| 生日 · 草莓蛋糕精装翻页书 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=birthday-book) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=birthday-book) | [birthday-book.json](cards/birthday-book.json) |
| 婚礼 · 橄榄枝火漆信封 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=wax-envelope) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=wax-envelope) | [wax-envelope.json](cards/wax-envelope.json) |
| 新年 · 好柿子鎏金刮刮卡 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=gold-scratch) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=gold-scratch) | [gold-scratch.json](cards/gold-scratch.json) |
| 圣诞 · 黄金梨撕纸卡 | [载入编辑](https://wakazhangjiahuang.github.io/peel-card-studio-repo/studio.html?id=christmas-pear) | [观看](https://wakazhangjiahuang.github.io/peel-card-studio-repo/?id=christmas-pear) | [christmas-pear.json](cards/christmas-pear.json) |

在工坊「形态」可载入档案、打开独立页、查看来源配置或下载原稿。v2 的五份示例来自本轮升级包。默认卡与生日礼书沿用原 ID，旧版配置可从 [默认卡历史原稿](https://github.com/wakazhangjiahuang/peel-card-studio-repo/blob/1bafe730986033221bf0b707a7d69e70c5845bd1/cards/default.json) 和 [生日礼书历史原稿](https://github.com/wakazhangjiahuang/peel-card-studio-repo/blob/1bafe730986033221bf0b707a7d69e70c5845bd1/cards/birthday-book.json) 查看。

## 编辑、交接与发布

1. 载入仓库档案，或在「发布海报」导入已有卡片 JSON。编辑文字和排版后可预览拆卡与双面内容。
2. **即时链接**使用 `?d=...` 分享内置图案和当前编辑。用「独立页预览」复核，再复制链接或生成二维码海报。二维码容量取决于链接长度。
3. **仓库短链**支持自定义图片。下载 JSON，将文件提交为 `cards/<短名>.json`，并在[卡片索引](cards/index.json)登记相同 ID 和卡片形态。已有卡片更新时沿用 ID。Pages 部署后通过 `?id=<短名>` 查看并生成对应海报。草稿 JSON 可重新导入工坊继续编辑。

## 维护入口

[工坊界面](studio.html)、[独立卡片页](index.html)、[纸艺引擎](core/engine.js)、[主题与风格目录](core/catalog.js)、[链接与 JSON 读取](core/codec.js)及[二维码模块](core/qr.js)均为静态文件。发布使用现有的 [GitHub Pages 工作流](.github/workflows/pages.yml)。

在仓库根目录运行 `python3 -m http.server 8000`，打开 `http://127.0.0.1:8000/studio.html` 进行本地复核。
