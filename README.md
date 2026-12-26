# QISHの窝

> QISH 的二次元小窝。  
> 流动的黑白漫画墙 · 2010s 漫番风个人博客 · Bangumi 番剧架 · 看板娘梓

**在线访问：** <https://elibertoandres49-oss.github.io/yoru-observatory/>

![QISHの窝 · 纯黑主题首页](screenshots/hero-dark.jpg)

![QISHの窝 · 纯白主题首页](screenshots/hero-light.jpg)

这是 **QISH 的个人博客**。没有日志，没有长篇角色档案——首页放上 QISHの窝的新招牌，中间是「关于我」和一面可以自己收藏番剧的 Bangumi 番剧架，末尾是本地图片分区。

整站背后是一面会缓慢流动的**黑白漫画墙**：眼睛特写、放学后的天台、拟声爆炸、对白气泡、猫、牛奶和饭团、蝴蝶结，以及写着 QISHの窝 的刊头。全部由原创 SVG 线稿组成，随黑 / 白主题切换成白墨或黑墨，不需要任何外部图片。

![番剧架：搜索并收藏后的样子](screenshots/bangumi-shelf-light.jpg)

![Bangumi 搜索：实时结果与『＋ 收藏』按钮](screenshots/bangumi-search-light.jpg)

> 截图里的番剧资料、封面、搜索词与收藏是 QA 阶段在浏览器中实时搜索 Bangumi 后留下的示例（「孤独摇滚！」「命运石之门」等）；**它们不会预置在访客的浏览器里**。第一次打开时番剧架是空的，搜索、收藏和清空都由访客自己操作。
>
> 图片分区截图里的海面夕阳、窗边光斑、月夜山影三张彩色照片是 Pillow 生成的测试夹具，同样**不在站点中预置**，站点初始相册为空。

<img src="screenshots/mobile-hero-dark.jpg" width="250" alt="QISHの窝 移动端纯黑首页">
<img src="screenshots/mobile-bangumi-light.jpg" width="250" alt="QISHの窝 移动端番剧架">

## 这一版改了什么

- **改名：QISHの窝**。站点标题、页眉／页脚品牌、首屏 Logo、OG 文案与说明都换成新名字；首屏 H1 为 `QISHの窝!` 的大字编排。
- **背景：流动黑白漫画墙**。不再是安静纯色页面：6 行原创漫画分镜缓缓横移，奇偶行反向流动，轻微倾斜并首尾无缝衔接。它只覆盖在各区块的纯色底之上、真正内容之下；文字有轻微光晕，关键正文在叠上墨迹后仍保持 ≥ 4.5:1 对比度。
- **新增：03 番剧架（Bangumi）**。用 Bangumi 公共 API 搜动画、翻页、查看条目，并把喜欢的番「＋ 收藏」到本机番剧架；支持新收藏置顶、移除、清空与刷新持久化。条目链接回 `bgm.tv/subject/{id}`，封面与元数据都来自 Bangumi。
- **删除：03 日志**。导航不再有「日志」项，首页 CTA 改为「去番剧架翻翻」；日志卡片、四篇模板、阅读弹窗和对应 JS 全部移除。导航现在是 `01 首页 / 02 关于我 / 03 番剧 / 04 图片`。
- **保留**：关于我（QISH 的资料与链接）、看板娘梓的真实 Live2D、纯黑 / 纯白背景切换、本地 Snapshots 相册、2010s 漫番风纸片与贴纸元素、无障碍与减弱动效支持。

## 立即打开

**在线：** <https://elibertoandres49-oss.github.io/yoru-observatory/>

**本地：**

- **Windows：** 双击 `start_site.bat`；它用本机 Python 启动只监听 `127.0.0.1` 的临时静态服务并自动打开浏览器。
- **手动：**

```bash
cd qish-nest
python serve_site.py
```

默认地址 `http://127.0.0.1:8765/`；8765 被占用时会自动选空闲端口并在控制台打印。需要 Python 3（仅标准库）与支持 WebGL 2 的 Edge / Chrome / Chromium 系浏览器。

> 不要用 `file://` 直接双击 `index.html`，浏览器跨域限制会阻止 `.moc3` 与贴图载入。请用在线网址或本地 HTTP 服务。

## 页面结构

| 区块 | 内容 | 预览 |
| --- | --- | --- |
| **01 首页 · QISHの窝!** | 单行漫画杂志式刊头 `QISHの窝`；问候「你好，我是 QISH。这里是我的二次元小窝。」；`VOL. 02 / 2026 · 冬号 / PERSONAL ANIME NEST` 角标；`去番剧架翻翻` 与 `先认识我一下` 两个入口。右侧是梓的 Live2D 漫画分镜与欢迎气泡。 | [纯黑](screenshots/hero-dark.jpg) · [纯白](screenshots/hero-light.jpg) · [平板](screenshots/tablet-hero-dark.jpg) |
| **02 关于我 · ABOUT ME** | QISH 作者档案卡（Q 字母标志、`ovo`、资料行、GitHub / bilibili / QISH 小站）与三章：动画与漫画、游戏与音乐、代码与折腾。文案改为 QISHの窝 的放学后基地。 | [黑](screenshots/about-dark.jpg) · [白](screenshots/about-light.jpg) |
| **03 番剧架 · BANGUMI SHELF** | 本机收藏架（00 起；空状态是一台画着「空」字的漫画电视）+「搜一部番，放进窝里」的 Bangumi 搜索台。搜索结果按动画条目筛选，含封面、标题、原名（如有）、年份／集数；每张可「＋ 收藏」，已收藏变「★ 已收藏」。 | [空状态](screenshots/bangumi-empty-light.jpg) · [搜索](screenshots/bangumi-search-light.jpg) · [已有收藏 · 白](screenshots/bangumi-shelf-light.jpg) · [已有收藏 · 黑](screenshots/bangumi-shelf-dark.jpg) |
| **04 图片分区 · SNAPSHOTS** | 原有本地相册完整保留：空状态漫画相框、多选／拖拽导入、缩略图网格、大图灯箱、方向键循环、删除、清空与 IndexedDB 持久化。 | [空状态](screenshots/gallery-empty-light.jpg) · [白](screenshots/gallery-light.jpg) · [黑](screenshots/gallery-dark.jpg) · [大图](screenshots/photo-lightbox.jpg) |
| **本回完 · 页脚** | 「窝里见。」结束卡；四项站点导航、社交链接、关于本站、web badges 与页脚。 | [页尾](screenshots/endcard-light.jpg) |

## Bangumi 番剧架

### 使用方式

1. 在「搜一部番，放进窝里」里输入番名，或点空状态里的快捷词（孤独摇滚 / 命运石之门 / 夏目友人帐 / 排球少年）。
2. 数据从 `https://api.bgm.tv/v0/search/subjects?limit=12&offset=0` 实时获取：`POST`，body 为 `{ keyword, sort: "match", filter: { type: [2], nsfw: false } }`；`type=2` 限定动画条目。搜索结果显示「找到 N 部动画 · 正在看第 a–b 部」。
3. 点「＋ 收藏」→ 立即出现在本机番剧架最前面，计数变为 `01`，toast 提示，搜索按钮变「★ 已收藏」；再点同一张卡的已收藏按钮或在架子上点 ×，就会移除。
4. 搜索超过 12 条时出现「再翻一批 →」，每次再取 12 条（最多浏览前 60 条）。每个标题都是 `https://bgm.tv/subject/{id}` 外链，在新窗口打开并带 `noopener noreferrer`。
5. 「清空本机番剧架」会先询问，确认后清空本地存储与架子；不影响 Bangumi 账号，因为这里没有 Bangumi 登录。

### 数据与隐私

- **收藏存在本机**：`localStorage["qish-bangumi-shelf-v1"]` 是 JSON 数组，只保存条目 id、中文标题、原名、封面 URL、年份、话数、得分 / 排名（如有）、状态、个人评分（新建收藏为 0）、添加时间与来源标记。没有账号、密码、Cookie 或上传接口。
- **容量与展示**：本机架子最多保留 300 部；默认显示前 15 部，通过「再摆几部」每次多展示 15 部（队列底部显示「已摆 n / total 部」）。移除 / 清空后计数、空状态与按钮状态同步更新。
- **内容来源**：搜索词会发送给 Bangumi 公共 API；封面图片在浏览结果或架子时从 `lain.bgm.tv` 加载（`referrerpolicy="no-referrer"`）。请求只在用户搜索 / 展示已收藏条目时发生，初次打开站点时没有外部请求；字体、脚本、模型与背景全部本地提供。
- **数据渲染**：Bangumi 返回的文本全部通过 `textContent` 写入 DOM；条目 id 必须是纯数字，条目链接只拼成 `https://bgm.tv/subject/{id}`，封面只接受 `lain.bgm.tv` / `bgm.tv` 的 HTTPS URL；不存在 HTML 注入路径。
- **容错**：无关键词的搜索在本地提示，不发起请求；Bangumi 超时 / 网络错误 / 非 200 状态会在搜索台显示友好提示，不破坏已保存的本机架子；封面加载失败会露出该卡的彩色首字占位（不留下破图标）。
- **离线范围**：已经保存在本机的标题列表与计数离线仍可读，但封面需要联网；新搜索必须联网。收藏是「这台浏览器」的，不跨设备或浏览器同步——如果以后需要所有访客看到同一份默认收藏，需要另加静态快照或后端，本版不包含。

## 黑白漫画墙

- `index.html` 开头只有一个空容器 `#manga-wall`（`aria-hidden="true"`）。`app.js` 的 `buildMangaWall()` 注入 8 个原创 `<symbol>`（眼睛特写、天台、拟声爆炸、对白气泡、猫、牛奶饭团、蝴蝶结、QISHの窝 刊头）并生成 6 行。
- 每行 = 2 个完全相同的 `.wall-group`，每组 8 个 `.wall-panel`（合计 6 行 × 16 = **96 个分镜节点**）。轨道从 `translate3d(0,0,0)` 平移到 `translate3d(-50%,0,0)`，因为两份内容等宽，循环无缝；`normal / reverse` 行交替，周期 84–126 秒，整体轻斜 `-1.2°`。
- 墙在版式上是一个普通固定层：`z-index: 1`，位于每个大区块自身纯色 `background-color` 之上、内容包装层 `z-index: 2` 之下。漫画卡片、相册、番剧架外壳等保持自己的纯色 / 浅彩底，直接把墙挡住，所以内容区域不会透出墨线。
- **墨色完全跟随主题**：`--wall-ink` 在黑色主题为 `rgba(255,255,255,.17)`，在白色主题为 `rgba(17,13,26,.12)`；墙内 SVG 只用 `currentColor` 与 `var(--t-bg)`，没有任何位图或外链素材。
- **对比与可读**：正文 / 辅助文字加了跟随主题底色的轻微 text-shadow 光晕；QA 计算了文字在背景纯色上的基线对比度，以及把同透明度墨色叠到底色后的最坏情况比值——黑 / 白主题 9 组关键文字分别最低 **7.17 : 1** 与 **5.91 : 1**（含 `.hero-desc`、关于我正文、番剧架说明、相册隐私说明与页脚说明）。
- **减少动态效果**：`prefers-reduced-motion: reduce` 时 `.wall-track` 的动画设为 `none`——墙仍然显示，但完全静止；跑马灯、梓的待机摆动 / 呼吸 / 光标跟随也停用，所有 `data-reveal` 内容直接显示。
- 背景的基底仍是精确的 `#000000` / `#FFFFFF`：`body`、首页、关于我、番剧架、图片分区、结束卡、页脚自身的 `background-color` 与 `background-image` 分别保持纯黑 / 纯白与 `none`；漫画墙是独立的叠加层，不是用背景滤镜把页面染色。

## 梓 · 轻量 Live2D 看板娘（保留）

- 模型仍为 `model/SingleEye.moc3`（928 × 2804、13 个画元、4 张 4096² 贴图），在首页天蓝漫画分镜里由 PIXI 以 2× 分辨率渲染；只有 1 个 canvas。
- 标签仍是「看板娘 梓」与「只负责打招呼」。没有角色档案、独眼观测台、手稿或配色栏目；博客主角是 QISH。
- 只写入右眼参数（`ParamEyeROpen`、`ParamEyeBallX/Y`、`ParamEyeBallRX/RY`），从未写左眼；眨眼只在 `1` / `0` 两个整帧间切换。停用运行库自动眨眼 / 呼吸 / 动作，由 `beforeModelUpdate` 写入已验证范围：身体重心 Z 约 ±1.55°、呼吸 0.46–0.75、头部小范围微动。
- 光标移动 → 视线 / 头部跟随；点击「眨一下眼」或点分镜区域 → 完整眨眼；减少动态效果时这些自动运动停用，手动按钮仍有效。
- 本次改版没有改 `model/` 或 `vendor/` 文件。

## 图片分区与主题（保留）

- **主题**：`html[data-theme="dark|light"]` + CSS 自定义属性；`<head>` 内联脚本在首屏前读取 `localStorage["qish-blog-theme"]`（键名沿用上一版，已选过白的浏览器升级后仍保持白色）；同步 `theme-color` 与 `color-scheme`。黑色 / 白色按钮带 `aria-pressed`、`aria-label`，白底黑字与黑底白字在 320px 也可用。
- **相册**：IndexedDB 数据库仍为 **`qish-after-school-gallery`** 对象仓库 `photos`（保留旧库名以便上一版已导入的照片继续出现）。Blob 保存在当前浏览器；不提供上传接口。最多 60 张、单张 ≤ 20 MB；支持 JPG / PNG / WebP / GIF / AVIF / BMP；先解码校验，损坏或不支持的格式跳过并提示。缩略图 `loading="lazy"`。
- **相册交互**：空状态选择 / 添加照片（原生 file chooser）、拖放遮罩、缩略图删除、大图 `<dialog>`、← → 循环、Esc / 关闭按钮 / 遮罩关闭与焦点归还、单图模式、清空确认、清空后焦点到「选择照片」。浏览器禁用 IndexedDB 时会给出会话内保存提示。

## 内容来源与可编辑位置

- QISH 资料：用户提供的 `QISH.github.io-main` 旧站与公开 GitHub 资料——网名 **QISH**、口头禅 **ovo**、喜欢动画 / 漫画 / 游戏 / 音乐，以及旧站的追番表、Rhythm 4K、聊天室、合成大千世等项目页。
- 没有编造真实姓名、生日、学校、职业、地址、私人邮箱或具体最爱番名；未使用旧站示例邮箱 `qish@example.com`，未使用蓝发旧头像，作者卡用原创 Q 字标志与 `ovo` 贴纸。
- 链接：GitHub <https://github.com/elibertoandres49-oss/QISH.github.io>、bilibili <https://space.bilibili.com/594604605>、QISH 小站项目页 <https://elibertoandres49-oss.github.io/QISH.github.io/projects.html>。
- 修改站点名字 / 页面文案：`index.html` 中对应的 `.brand-copy`、`#hero-title`、`.hero-lead`、`.hero-desc`、`#bangumi-title`、`.about-body`、`.footer-brand` 等。修改漫画墙图案：`app.js` 的 `buildMangaWall()` 中 `<symbol>` 与行定义。
- 修改 Bangumi 收藏行为的常量在 `app.js` 的 Bangumi 区块：`BGM_SEARCH_LIMIT=12`、`BGM_MAX_SHELF=300`、`BGM_SHELF_KEY`。

## 目录结构

```text
qish-nest/
├─ index.html                 单页：漫画墙容器 / 01 首页 / 02 关于我 / 03 Bangumi 番剧架 / 04 图片分区 / 页尾
├─ styles.css                 v4 漫画墙、番剧架、2010s 纸片视觉、双主题、相册、Live2D 舞台与响应式
├─ app.js                     漫画墙生成、Bangumi 搜索与本地收藏、Live2D 看板娘、主题、相册
├─ serve_site.py              仅回环的本地静态服务（Python 标准库）
├─ start_site.bat             Windows 启动脚本
├─ .nojekyll                  GitHub Pages 静态托管标记
├─ README.md · QA_REPORT.md · NOTICES.md · qa-report.json
├─ assets/og-cover.jpg        1200 × 750 新 OG 封面（由 QISHの窝 黑色首页生成）
├─ screenshots/               19 张 QISHの窝 v4 JPG 预览（黑白首页、关于我、番剧架、相册、移动端、平板）
├─ model/                     SingleEye 模型、纹理与动作（沿用，未改）
└─ vendor/                    Live2D Cubism Core / PixiJS / pixi-live2d-display（沿用，未改）
```

## 验证摘要

2026-12-26 在真实 Microsoft Edge（Headless，Chromium，WebGL 2 / SwiftShader）上完成两套 Playwright 验证：本地随机回环端口的 **97 项**，以及部署后对公开 HTTPS 地址的 **37 项**冒烟。合并 **134 / 134 项通过**，`failed = []`。

| 套件 | 数量 | 覆盖 |
| --- | --- | --- |
| 本地 `qa/qish_nest_qa.py` | **97 / 97** | 新品牌与 QISHの窝 H1、日志移除（DOM / 导航 / 文本）、6 行 96 格漫画墙与真实位移、黑 / 白基底与叠墨对比度、主题记忆与首屏、Live2D 跟随 / 眨眼 / 右眼通道 / 轻摆、关于我、Bangumi 搜索 / 翻页 / 收藏 / 移除 / 清空 / 持久化 / 封面解码 / 仅 Bangumi 外部请求、相册导入 / 灯箱 / 删除 / 清空 / 持久化、8 档响应式、移动端 390 与 320 触摸流程、减弱动效、错误与网络 |
| 线上 `qa/qish_nest_live.py` | **37 / 37** | 公开 HTTPS 200 与 `qish-nest-v2`、新首页与品牌、日志移除、线上漫画墙 6 / 96 / 实际流动、线上模型与梓跟随、纯白切换及刷新保留、线上 Bangumi 搜索 `孤独摇滚` / 收藏 `孤独摇滚！` / 刷新保留 / 清空 / 封面来自 `lain.bgm.tv`、线上相册导入与持久化 / 大图 / 清空、线上移动端菜单 / 番剧搜索两列 / 相册两列 / 大图、资源与外部请求检查 |

关键实测：

- **漫画墙**：6 行 / 6 条动画轨道 / 96 个分镜 / 12 个等宽循环组；直接读取相邻时间点的 Computed `transform`，6 行全部在动。`aria-hidden=true`、`pointer-events:none`。**去掉**墙后主题底色仍是 `rgb(0,0,0)` / `rgb(255,255,255)` 且 `background-image:none`。
- **主题 / 对比**：两层对比都测——纯基底上 9 组关键正文的最低对比度黑 / 白为 10.69 / 7.64（`.gallery-privacy` 等加固前基线也过 4.5）；叠上对应墨色后最低 **7.17 : 1（黑）/ 5.91 : 1（白）**。首页、关于我、番剧架、图片分区、页尾底色均随黑 / 白即时切换；白色主题与浅墨墙在 reload 后保留。
- **Bangumi（真实公共 API）**：搜「孤独摇滚」得到 19 条中的前 12 条，首条「孤独摇滚！」；封面 400px 图全部解码；添加后本地键 `qish-bangumi-shelf-v1` 有 1 条，刷新仍在，搜索按钮变「★ 已收藏」；再加一条时新的在前，移除后按钮 / 计数 / 本地键三者同步；「命运石之门」共 52 条，翻页后显示「第 13–24 部」；清空后 `localStorage` 移除且刷新仍空。**只有一个外部域名组合**：`api.bgm.tv` 与 `lain.bgm.tv`，所有实测响应 200；初始加载不触发任何外部请求。
- **Live2D / 梓**：模型 928 × 2804、13 画元、1 canvas；光标右上 `gx≈+0.05, hy≈+0.84`、左下 `gx≈−0.04`，右眼通道与 `applied` 一致、无任何左眼写入；眨眼采样 `[0,1]`；待机 `bz −1.21…+1.55`、`bx −0.56…+0.72`、`breath 0.46…0.75`。
- **相册**：真实 chooser 一次导入 3 张（最新在前）；删除中间一张 reload 剩 2 张；大图里删除接下一张并进入单图；`.txt` 不部分入库；清空后 reload 为空；手机 390 × 844 两列、无横向溢出并完整解码。
- **响应式**：1920×1080、1440×900、1280×720、1180×800、1024×768、920×768、768×1024、600×900、390×844、320×640 全部无横向溢出、页眉不重叠、`QISHの窝!` 大字不越出文案列；移动端菜单 `Esc` 归焦与四段导航无「日志」。
- **减弱动效**：6 条漫画墙轨道 `animation-name:none`（仍保留 96 个节点，静态壁纸）；待机 `bx=by=bz=0`、`breath=.46`、光标不驱动；22 / 22 个 `data-reveal` 直接可见。
- **线上**：<https://elibertoandres49-oss.github.io/yoru-observatory/> 标题「QISHの窝 · 个人博客」、`site-version=qish-nest-v2`；桌面全流程累计 78 个本站响应、其中模型 / vendor 60 个，全部 < 400，无失败 / 错误；线上移动端 390 × 844 的标题、菜单、番剧架与图片分区均通过。

完整记录见 [QA_REPORT.md](QA_REPORT.md)；逐项原始结果见 [qa-report.json](qa-report.json)。

### 复现

```powershell
python qa\qish_nest_qa.py          # 本地随机回环端口 → qa/qish_nest_qa/report.json
python qa\qish_nest_live.py        # 公开 HTTPS → qa/qish_nest_qa/live_report.json
python qa\merge_qish_nest_report.py
python qa\capture_qish_nest_previews.py   # 重拍 screenshots/ 与 assets/og-cover.jpg
```

## 部署

这是纯静态站点，全部资源为相对路径，可放在 GitHub Pages、Cloudflare Pages、Netlify 或任何静态 Web 服务器根目录 / 子目录。当前线上版本仍托管在原来的公开网址：

<https://elibertoandres49-oss.github.io/yoru-observatory/>

仓库名沿用首轮部署的 `yoru-observatory`，以保持公开 URL 不变；站内品牌与内容已全部是 QISHの窝。服务器只需正常返回静态 `.html / .css / .js / .json / .moc3 / .png`；用户导入的照片与 Bangumi 收藏不经过服务器，无需后端或数据库。

## 说明

- 「梓」是用户为 Live2D 看板娘指定的名字；页面里的欢迎气泡与看板标签是轻量展示包装，不代表对原模型的官方命名或授权声明。
- Bangumi 番剧名称、封面与资料的权利属于各自权利人；本站在用户主动搜索时通过公开 API 展示这些资料，并链接回 Bangumi 条目页面。站点不预置、不缓存、不上传用户的 Bangumi 收藏。
- 第三方运行库、模型来源、示例封面、隐私与商用提示见 [NOTICES.md](NOTICES.md)。
