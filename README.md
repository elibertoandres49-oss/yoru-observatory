# QISHの窝

> QISH 的二次元小窝。  
> 用你提供的漫画素材拼成的流动黑白漫画墙 · 黑白漫画 UI · 保留原色的番剧封面与相册 · 看板娘梓

**在线访问：** <https://elibertoandres49-oss.github.io/yoru-observatory/>

![QISHの窝 · 黑白主题首页](screenshots/hero-dark.jpg)

![QISHの窝 · 白纸黑墨主题首页](screenshots/hero-light.jpg)

这是 **QISH 的个人博客**，视觉语言来自用户提供的 36 张黑白漫画页：站点外壳只使用黑、白与灰阶，标题像漫画刊头，卡片像分镜格子，按钮像墨块，背景是真正从那些漫画页里裁出的分镜组成的滚动墙。**Bangumi 番剧封面和相册照片保留原来的彩色**，不套灰度滤镜。

![Bangumi 番剧架：黑白 UI + 原色番剧封面](screenshots/bangumi-shelf-light.jpg)

![Bangumi 实时搜索：黑白漫画 UI 中的『＋ 收藏』按钮](screenshots/bangumi-search-light.jpg)

> 截图里的番剧条目与封面是 QA 时实时搜索 Bangumi 后留下的示例状态；封面保留 Bangumi 原图颜色。访客第一次打开时番剧架是空的。
>
> 相册截图里的三张测试图是 QA 夹具，在界面中按原色显示；它们不预置在站点中，首次打开相册为空。

<img src="screenshots/mobile-hero-dark.jpg" width="250" alt="QISHの窝 手机黑白首页">
<img src="screenshots/mobile-bangumi-light.jpg" width="250" alt="QISHの窝 手机番剧架">

## 这次改了什么（v6 更新）

- **番剧封面和相册恢复原色**：Bangumi 封面、缩略图与灯箱大图不再使用 `grayscale` 滤镜，直接按原图颜色显示。黑白的只是站点外框、漫画墙与梓的 Live2D 画布。
- **Bangumi 式多条件搜索**：关键词可留空，按**类型**（TV / 剧场版 / OVA / OAD / WEB / 动态漫画）、**年份**（2010–今年，更早也有单独选项）、**最低评分**（6.0–9.0+）、**排序**（相关度 / 热度 / 排名 / 评分）和 **标签**（最多 8 个，逗号分隔）找番；不再只是按名字搜。
- **真实分页与总页数**：每次显示 12 部，同时显示「第 x / 共 y 页 · 每页 12 部」；提供首页、上一页、页码、下一页、末页与「跳到第 N 页」。移除旧版「再翻一批」和 60 条上限，翻页直接使用 Bangumi 返回的 `total` 计算页数。

以下是黑白版保留的设定：

- **背景改用 ZIP 里的素材拼**：来源是 `A:\qq\5821948a5f6b9a4f93e6c575.zip` 的 36 张 800px 宽黑白漫画页。处理脚本按页面里的天然留白切出 **48 块分镜**，转为 WebP 存入 `assets/manga-wall/`，再以每行 8 块 × 2 份组成 6 行、**96 个 `<img>` 分镜节点**的流动墙。旧的 8 个原创矢量分镜彻底移除。
- **站点外壳变成黑白**：导航、标题高光、按钮、标签、资料卡边框、番剧卡片和相册控件的界面颜色只保留黑、白、灰阶——不再有粉、蓝、黄、薄荷绿或紫色；卡片与控件的圆角改成方角分镜 / 印刷墨块几何，并加入网点纸（screentone）底纹。
- **媒体保留原色**：漫画墙是黑白原页拼贴；梓的 Live2D 画布由灰度滤镜显示；Bangumi 封面与相册缩略图 / 大图按原色显示。用户上传的照片仍按原样保存在 IndexedDB，未改色、未上传。
- **保留**：QISHの窝 名字与首屏、关于我、03 番剧架（Bangumi 搜索 / 本机收藏）、04 图片分区、纯黑 / 纯白主题切换、梓的 Live2D 看板娘、无日志的四段结构。

## 漫画墙：从 ZIP 到 96 个流动分镜

1. **素材**：`A:\qq\5821948a5f6b9a4f93e6c575.zip` 内含 36 张 JPG（约 800 × 1160，`L` 灰度模式）。这些是用户提供的漫画页，原图不直接上传到站点。
2. **切分**：`qa/build_manga_wall_assets.py` 读取 ZIP 中图片，逐行统计墨迹比例，把整行留白（墨迹 < 2.5% 的连续白带）视为分镜之间的横向间隙；保留高度 ≥ 50px 的内容带，取每页最大的一块作为第一批，再对多格页面取第二块，最终从全部 36 页得到 **48 个分镜块**（覆盖 36 / 36 页）。每块元数据（源文件、裁切坐标、输出尺寸）记录在 `qa/manga_wall_assets/manifest.json`，可在切分总览 `qa/manga_wall_assets/tiles_contact.jpg` 中查看。
3. **输出**：裁剪结果统一转成宽 720px 的灰度 WebP（`wall-01.webp` … `wall-48.webp`，共约 4.1 MB），放入 `assets/manga-wall/`。同时生成 `wall-data.js`，包含 48 个图片相对路径与 6 行排布。
4. **拼排**：`app.js` 的 `buildMangaWall()` 只读取 `window.QISH_MANGA_WALL`。每行取 8 个不同分镜，复制成两份等宽 `.wall-group` 放进 `.wall-track`；轨道从 `translate3d(0,0,0)` 到 `translate3d(-50%,0,0)` 无缝循环，6 行交替反向，周期分别为 102 / 82 / 116 / 90 / 124 / 96 秒；每行带少量水平偏移与整体 `-1.2°` 倾斜。
5. **总数**：6 行 × 8 块 × 2 份 = **96 个图片面板**，仅请求 **48 个去重后的本站资源**；没有旧 SVG、没有外链图片、没有额外字体。图片在本站内，初次加载即可看到墙。
6. **主题适配**：白色主题用漫画原作的白纸黑墨，`opacity: 0.22`；黑色主题用 `invert(1)` 变成黑底白墨，`opacity: 0.185`。墙层仍是 `z-index:1`：在每个区块的纯色底之上、正文内容 `z-index:2` 之下；卡片 / 面板有自己的纸色，会盖住墙。`prefers-reduced-motion` 下轨道停止移动，静止保留 96 个分镜。

> 墙内漫画页的著作权属于原权利人；此次仅按照用户提供的素材用于该个人站点的背景拼贴，详见 [NOTICES.md](NOTICES.md)。站点代码不声称拥有这些漫画素材。

## 黑白漫画外壳 UI（媒体保留原色）

- **颜色**：`styles.css` 中 80 余个界面色值、`index.html` 内联 SVG 色值全部转成精确中性的灰阶（所有 RGB 三通道相等）；`--t-accent / --t-pink / --t-yellow / --t-kicker-bg` 等在 v5 末段统一改为黑、白、灰。只有墨色 `#141414`、纸张 `#f4f4f4`、`#efefef`、`#ffffff`、以及各级灰；**没有任何彩色强调色**。内联 favicon 也改为灰白底、黑描边、白星。
- **形状**：卡片 / 面板多为 3–4px 方角（原先是 20px+ 大圆角），按钮、导航、主题开关、标签变为印刷墨块式的小圆角方形。主按钮反相：白纸主题为黑底白字，黑墨主题为白底黑字；搜索台（固定浅灰纸面）里的搜索按钮始终是黑底白字。
- **网点纸**：`.bgm-search-block`、`.profile-card` 与深色空状态使用细密的 `radial-gradient` screentone 圆点；漫画墙本身带原页的灰度网点。`.mascot-stage` 的蓝天 / 黄色圆、气泡粉色等已全部灰阶化，保留放射线、网点与漫画对白气泡。
- **图片（v6 修正）**：`#live-canvas { filter: grayscale(1) contrast(1.06) }` 与漫画墙的 `filter: grayscale(1) contrast(1.1) invert(0|1)` + 透明度保留；**`.anime-poster img`、`.photo-open img`、`#photo-dialog-img` 在 v6 中明确恢复 `filter: none`**，封面与相册原图颜色不再被转灰。其它内容（SVG 图标 / 文字 / 边框）是中性灰或 `currentColor`。
- **基底**：纯黑 `#000000` / 纯白 `#ffffff` 的主题切换保留；`body / #home / #about / #bangumi / #gallery / .endcard / .site-footer` 自身背景仍严格为纯色，漫画墙是独立叠加层。
- **对比度**：9 组关键正文在纯底上的最低对比度为 **12.29:1（黑）/ 9.74:1（白）**；把墙图的“最坏情况满墨”按各自 opacity 叠到底色上，最低仍为 **7.82:1（黑）/ 5.76:1（白）**。辅助文字带有主题底色光晕。
- **自动化核查**：本地 QA 遍历全部样式表 `cssText`，没有任何非中性 RGB / hex；检查梓画布仍为灰度，而 Bangumi 封面、相册缩略图 / 大图的计算 `filter` 为 `none`（已恢复原色）。

## 页面结构（保留 v4 的信息架构）

| 区块 | 内容 | 预览 |
| --- | --- | --- |
| **01 首页 · QISHの窝!** | `VOL. 02 / 2026 · 冬号 / PERSONAL ANIME NEST`，单行 `QISHの窝!` 漫画刊头，「你好，我是 QISH。这里是我的二次元小窝。」；CTA「去番剧架翻翻」/「先认识我一下」；右侧梓的黑白 Live2D 舞台。 | [黑](screenshots/hero-dark.jpg) · [白](screenshots/hero-light.jpg) · [平板](screenshots/tablet-hero-dark.jpg) |
| **02 关于我 · ABOUT ME** | QISH 作者档案卡（Q 标志、`ovo`、资料行、GitHub / bilibili / QISH 小站）与三章：动画与漫画、游戏与音乐、代码与折腾。档案卡现在是灰白网点纸卡。 | [黑](screenshots/about-dark.jpg) · [白](screenshots/about-light.jpg) |
| **03 番剧架 · BANGUMI SHELF** | 本机收藏架（`00` 起；空状态是写着「空」的黑白漫画电视）+ Bangumi 多条件搜索台：关键词可留空，类型 / 年份 / 最低评分 / 排序 / 标签筛选；每页 12 部，显示「第 x / 共 y 页」，有页码、首页 / 末页与跳页。**番剧封面已恢复原色**。 | [空状态](screenshots/bangumi-empty-light.jpg) · [搜索](screenshots/bangumi-search-light.jpg) · [收藏 · 白](screenshots/bangumi-shelf-light.jpg) · [收藏 · 黑](screenshots/bangumi-shelf-dark.jpg) |
| **04 图片分区 · SNAPSHOTS** | 本地相册功能完整保留：多选 / 拖拽导入、缩略图、大图灯箱、方向键循环、删除、清空、IndexedDB 持久化；**照片按原色显示**（v6 已去掉相册的灰度滤镜）。 | [空状态](screenshots/gallery-empty-light.jpg) · [白](screenshots/gallery-light.jpg) · [黑](screenshots/gallery-dark.jpg) · [大图](screenshots/photo-lightbox.jpg) |
| **本回完 · 页尾** | 「窝里见。」结束卡；四项导航、社交链接、关于本站、web badges；页脚与结束卡同样已灰阶化。 | [页尾](screenshots/endcard-light.jpg) |

## Bangumi 番剧架：多条件搜索 + 真实分页（v6）

- **搜索**：`POST https://api.bgm.tv/v0/search/subjects?limit=12&offset=N`，body `{keyword, sort, filter}`；结果只保留动画（type 2）条目。
  - `keyword`：番名 / 别名 / 关键词，**可以留空**。
  - `filter.tag`：类型（TV / 剧场版 / OVA / OAD / WEB / 动态漫画）与用户填写的标签合并（最多 8 个，支持逗号 / 顿号 / 空格分隔）。
  - `filter.air_date`：年份选项生成 `>=YYYY-01-01` 与 `<下一年的 01-01`；「2009 年及以前」使用 `<2010-01-01`。年份下拉由 `new Date().getFullYear()` 生成最近的年份，含 2010 至今年和「更早」。
  - `filter.rating`：最低评分 6.0 / 7.0 / 7.5 / 8.0 / 8.5 / 9.0 分以上，发送 `[">=N"]`。
  - `sort`：`match` 相关度、`heat` 热度、`rank` 排名、`score` 评分；`nsfw:false` 始终保留。
  - 关键词与所有筛选都为空时本地提示，不发请求；只选筛选（例如关键词留空 + TV + 2025 + 7 分以上 + 恋爱/校园）即可直接搜。
- **显示页数 / 翻页（不再限制 60 条）**：每页 12 部，按 Bangumi 返回的 `total` 计算 `Math.ceil(total / 12)` 页。搜索提示显示「找到 N 部动画 · 第 x / y 页 · 共 y 页」；分页条显示「第 x / 共 y 页 · 每页 12 部」。提供首页、上一页、页码按钮（含省略号）、下一页、末页和「跳到第 N 页」，不可用的方向按钮禁用；新搜索回到第 1 页，点击页码后滚回结果顶部。旧的「再翻一批」与 `#bgm-more` 已删除，`offset` 只由页码计算。
- 条目：标题链接 `https://bgm.tv/subject/{数字id}`，新窗口并带 `noopener noreferrer`；封面从 `https://lain.bgm.tv/r/400/...` 按需加载，失败时露出灰阶首字占位；所有远程文本用 `textContent` 写入，id / 链接 / 封面 URL 都校验后使用。**v6 起封面按原色显示**（`filter: none`，不再灰度转黑白）。
- 收藏：`localStorage["qish-bangumi-shelf-v1"]`，只存数字 id、标题、原名、封面 URL、年份、话数、评分 / 排名（如有）、状态、添加时间、来源标记；最多 300 部，一次显示 15 部，「再摆几部」每次 +15。新收藏置顶，可在卡片 × 或「清空本机番剧架」移除；确认清空不影响任何 Bangumi 账号。
- 网络：初始加载 **0 个外部请求**；只有用户搜索或展示已收藏条目时才访问 Bangumi API / 封面域（`api.bgm.tv`、`lain.bgm.tv`）；字体、模型、漫画墙与界面全部本地。数据是这台浏览器本地收藏，不跨设备同步；无登录，也没有上传。

## 梓、主题与相册（保留）

- **梓**：`model/SingleEye.moc3` 928 × 2804、13 个画元；只写右眼 `ParamEyeROpen` / `ParamEyeBallX/Y` / `ParamEyeBallRX/RY`，无任何左眼写入；眨眼只在 `[0,1]` 两帧之间，待机由 `beforeModelUpdate` 驱动身体重心 Z 约 ±1.55°、呼吸 0.46–0.75。看板娘仍在首页轻量出现，没有额外角色档案。Live2D 画布由 CSS 灰度显示，原始模型与贴图未改。
- **主题**：`localStorage["qish-blog-theme"]`（键名沿用），`<head>` 内联脚本首屏前恢复；白色主题 / 黑色主题分别切换 `data-theme`、`theme-color`、按钮 `aria-pressed`，墙图同步在正相（黑墨白纸）与反相（白墨黑纸）之间切换。
- **相册**：IndexedDB `qish-after-school-gallery` / `photos`（库名沿用，上一版照片可继续显示）；Blob 原图本地保存、不上传；原图彩色数据不被改写，**v6 起缩略图与灯箱大图恢复原色显示**（移除了相册的 grayscale 滤镜）。支持 JPG / PNG / WebP / GIF / AVIF / BMP，单张 ≤ 20 MB、最多 60 张；空状态、拖拽、删除、清空、单图模式、焦点归还与移动端两列布局均保留。
- **减弱动效**：6 条墙轨 `animation:none`、跑马灯 / 梓待机 / 光标跟随停用，内容全部直接显示；手动主题 / 搜索 / 收藏 / 相册按钮仍可用。

## 内容来源与可编辑位置

- QISH 资料来自用户提供的 `QISH.github.io-main` 旧站与公开 GitHub 资料：网名 **QISH**、口头禅 **ovo**、喜欢动画 / 漫画 / 游戏 / 音乐，以及旧站已有的追番表、Rhythm 4K、聊天室、合成大千世与 QISH 小站项目页链接。没有编造真实姓名、生日、学校、职业、住址、私人邮箱或具体最爱番名；未使用旧站示例邮箱 `qish@example.com` 或蓝发旧头像。
- 链接：GitHub <https://github.com/elibertoandres49-oss/QISH.github.io>、bilibili <https://space.bilibili.com/594604605>、QISH 小站项目页 <https://elibertoandres49-oss.github.io/QISH.github.io/projects.html>。站内无日志板块。
- **换漫画墙素材**：替换 `A:\qq\5821948a5f6b9a4f93e6c575.zip` 后重新运行 `python qa\build_manga_wall_assets.py`；脚本会重写 `assets/manga-wall/wall-*.webp`、`wall-data.js` 与 QA manifest / contact sheet。当前实现读取脚本顶部的 `ZIP_PATH` 常量。
- **改配色 / 圆角 / 网点**：`styles.css` 末段的 `v5` 区块集中管理单色 token、灰度滤镜、方角几何和网点纸；更末尾的 `v6` 区块是 Bangumi 多条件搜索 / 分页 UI 与「媒体恢复原色」的覆盖规则（`.anime-poster img`、`.photo-open img`、`#photo-dialog-img` 均为 `filter:none`）。`index.html` 无彩色内联样式（favicon 也已灰阶化）。若以后想改回灰度媒体，只需把 v6 那三条 `filter: none` 改回 `grayscale(1)`，不涉及 IndexedDB 原图。
- **改文案 / 名称**：`index.html` 的 `.brand-copy`、`#hero-title`、`.hero-lead`、`.hero-desc`、`#bangumi-title`、`.about-body`、页脚；Bangumi 行为常量在 `app.js`：`BGM_SEARCH_LIMIT`、`BGM_MAX_SHELF`、`BGM_SHELF_KEY`。

## 目录结构

```text
qish-nest/
├─ index.html                 单页结构与内联 SVG（均已灰阶化）
├─ styles.css                 黑白主题、单色 UI、网点 / 方角 / 灰度滤镜、响应式
├─ app.js                     从 wall-data.js 拼漫画墙、Bangumi 番剧架、Live2D、相册
├─ serve_site.py · start_site.bat · .nojekyll
├─ README.md · QA_REPORT.md · NOTICES.md · qa-report.json
├─ assets/
│  ├─ og-cover.jpg            1200 × 750 黑白 OG 封面（新版首页生成）
│  └─ manga-wall/
│     ├─ wall-01.webp … wall-48.webp   从用户 ZIP 漫画页切出的 48 个黑白分镜（720px 宽）
│     └─ wall-data.js         48 张图的排布：6 行 × 8 块 × 2 份
├─ screenshots/               19 张新版 JPG 预览（黑白外壳 / 墙 / 梓，番剧封面与相册原色）
├─ model/                     SingleEye 模型、纹理与动作（沿用，未改）
└─ vendor/                    Cubism Core / PixiJS / pixi-live2d-display（沿用，未改）
```

## 验证摘要

2026-12-26 在真实 Microsoft Edge（Headless、Chromium、WebGL 2 via SwiftShader）上：本地 **110 / 110** 项自动检查通过，线上 HTTPS 冒烟 **43 / 43** 项通过，合并 **153 / 153 项通过**，`failed = []`。原始数据见 [qa-report.json](qa-report.json)，逐项摘要见 [QA_REPORT.md](QA_REPORT.md)。

关键实测：

- **墙素材**：96 个 `#manga-wall img` 全部加载成功，去重后 48 个源文件，`QISH_MANGA_WALL.version = qish-manga-wall-v2`，墙内旧 `svg/use` 数量 0；6 个 `.wall-track` 的 `normal / reverse` 交替，650 ms 内 6 / 6 行 transform 变化，6 行两份组宽差 < 0.002 px。
- **黑白外壳 + 原色媒体**：本地 QA 扫描全部样式表文本——没有任何非中性颜色；`#live-canvas` 计算后 `filter` 含 `grayscale(1) contrast(1.06)`；**Bangumi 封面与相册缩略图 / 大图的计算 `filter` 为 `none`（彩色）**；白主题墙图 `invert(0)`、黑主题 `invert(1)`，刷新与深滚切换都保持。`html` 内联 SVG、favicon 没有残留彩色值。v6 初次 QA 曾发现的新分页文字两处轻微紫灰被清零为纯中性灰。
- **对比度**：9 组关键正文纯底最低 12.29:1（黑）/ 9.74:1（白）；按墙 opacity 叠上最坏满墨后最低 **7.82:1（黑）/ 5.76:1（白）**。同时墙图仍保持 0.185（黑）/ 0.22（白）的透明度，漫画分镜依然可见。
- **主题与背景**：七表面在暗色全为 `rgb(0,0,0)` / `background-image:none`，亮色全为 `rgb(255,255,255)` / none；白色墙面正相、黑墙面反相；reload 持久；深滚切换即时。
- **功能回归**：Bangumi 真实公共 API 搜「孤独摇滚」12 条（首条「孤独摇滚！」）→ 找到 19 部、共 2 页；「命运石之门」找到 52 部、共 5 页，点下一页请求 `offset=12` 且内容换页，跳页到第 3 页、末页显示余量、首页回到第 1 页；只选筛选（关键词留空）也搜出结果并带总页数；添加一条 → `01` / localStorage 1 条、刷新仍保留、清空后为空；相册导入 3 张 / 灯箱 / 删除 / 清空 / 持久化；梓模型 928 × 2804、视线与头部跟随、眨眼 `[0,1]`、无左眼写入、待机摆动与呼吸正常；所有断点无横向溢出。
- **线上**：<https://elibertoandres49-oss.github.io/yoru-observatory/> 标题 `QISHの窝 · 个人博客`、`site-version=qish-nest-v4`；线上加载 96 个墙图（48 去重）并实际流动；线上翻页、仅筛选搜索、彩色封面 / 相册与 390 × 844 移动端通过；无失败请求 / 页面错误，外部请求仅 Bangumi API / 封面域。

### 复现 / 重新生成

```powershell
python qa\build_manga_wall_assets.py     # ZIP → assets/manga-wall + QA manifest & contact sheet
python qa\qish_nest_qa.py                # 本地 110 项 → qa/qish_nest_qa/report.json
python qa\qish_nest_live.py              # 公开 HTTPS 43 项 → qa/qish_nest_qa/live_report.json
python qa\merge_qish_nest_report.py      # → qa-report.json
python qa\capture_qish_nest_previews.py  # 重拍 screenshots/ 与 assets/og-cover.jpg
```

## 部署

纯静态站点，所有资源均相对路径。当前仍托管于原公开地址：

<https://elibertoandres49-oss.github.io/yoru-observatory/>（仓库名沿用 `yoru-observatory`）。

服务器只需正常返回静态 `.html / .css / .js / .json / .moc3 / .png / .webp`；用户相册与 Bangumi 本机收藏不经过服务器，无需后端或数据库。

## 说明

- 背景漫画页由用户提供，著作权属于原权利人；本站仅按用户要求用于背景拼贴。详见 [NOTICES.md](NOTICES.md)。
- 「梓」是用户为 Live2D 看板娘指定的名字；欢迎气泡与看板标签仅作轻量展示包装，不代表模型原权利人的官方名称或授权。
- Bangumi 番剧名称、封面与资料权利属于各自权利人；站点只在主动搜索时展示并链接回 `bgm.tv`，不预置、不缓存到服务器，也不上传用户本机收藏。
