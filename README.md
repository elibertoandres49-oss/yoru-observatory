# QISH 的放学后

> 你好，我是 QISH。这里是我的私人小站。  
> 2010s 漫画 / 番剧风格个人博客 · 看板娘梓 · 纯黑 / 纯白主题 · 本地图片分区

**在线访问：** <https://elibertoandres49-oss.github.io/yoru-observatory/>

![纯黑主题下的「QISH 的放学后」首页](screenshots/hero-dark.jpg)

![纯白主题下的「QISH 的放学后」首页](screenshots/hero-light.jpg)

这是一本画给 QISH 自己的放学后读物：大号漫画标题、粗描边、偏移硬阴影、网点纸、放射线和对话气泡。主要内容是 **QISH 本人**——喜欢什么、在玩什么、在折腾什么，以及一些想记下来的日常。

梓只做首页的**轻量看板娘**：打个招呼、眨眨眼、跟着光标转一下视线。没有角色档案、独眼观测台、设定手稿或配色介绍；博客的正片是 QISH。

![日志：四篇首批文章的漫画分镜式卡片](screenshots/journal-light.jpg)

![图片分区：导入测试图片后的样子](screenshots/snapshots-light.jpg)

> 预览里的三张彩色照片是测试阶段用 Pillow 程序生成的抽象示例图（海面夕阳、窗边光斑、月夜山影），**不在站点中预置**；网站第一次打开时相册是空的。预览页中只用它们展示图片分区的效果。

<img src="screenshots/mobile-hero-dark.jpg" width="260" alt="移动端纯黑主题首页">

<img src="screenshots/mobile-snapshots.jpg" width="260" alt="移动端图片分区：导入测试照片后的两列相册">

## 这一版是什么

- **关于 QISH，而不是关于角色**：首屏问候、个人档案卡、三个兴趣章节与四篇日志都从 QISH 出发。资料取自你提供的 `QISH.github.io-main` 旧站、公开仓库资料与旧站既有页面：QISH、`ovo`、动画 / 漫画 / 游戏 / 音乐、追番表、Rhythm 4K 音游、聊天室、合成大千世。
- **2010 年代漫番味**：天蓝、草莓粉、柠檬黄、薄荷绿的浅彩纸面板；大号粗黑标题；`★`、`✦`、拟声词、页角编号、胶带、纸片与网点；固定页眉像动画杂志的连载导航。
- **梓是看板娘**：真实 Live2D 模型放在首页天蓝色漫画分镜里，标签只写「看板娘 梓」与「只负责打招呼」。她会跟随光标、眨眼、呼吸和轻轻摆动；除此之外不再有大段介绍。
- **两种纯色背景**：整站可在纯黑 `#000000` 与纯白 `#FFFFFF` 之间切换，偏好保存在本机。本次改版的 localStorage 键为 `qish-blog-theme`。
- **本地图片分区**：多选导入、拖拽导入、照片墙、大图查看、上一张 / 下一张、键盘方向键、删除与清空。原图只存在当前浏览器的 IndexedDB 中，不上传服务器。
- **依然纯静态**：HTML + CSS + 原生 JavaScript，没有框架、没有构建步骤、没有 CDN、字体或追踪请求。

## 立即打开

**直接在线访问：** <https://elibertoandres49-oss.github.io/yoru-observatory/>

**离线 / 本地运行：**

- **Windows：** 双击 `start_site.bat`。它会用本机 Python 启动一个只监听 `127.0.0.1` 的临时静态服务，并自动打开默认浏览器。
- **macOS / Linux 或手动启动：**

```bash
cd qish-after-school
python serve_site.py
```

默认地址是 `http://127.0.0.1:8765/`；如果 8765 被占用，会自动换一个空闲端口并在控制台打印实际地址。

> **不要直接双击 `index.html`。** 浏览器在 `file://` 下的跨域限制会阻止 `.moc3` 与贴图载入。请使用在线网址、本地服务，或将整个文件夹放到任意静态 HTTP/HTTPS 服务。  
> 本地运行只需要 Python 3（标准库，无需 `pip install`）和一款支持 WebGL 2 的 Edge / Chrome / Chromium 系浏览器。

## 页面结构

| 区块 | 内容 | 预览 |
| --- | --- | --- |
| **01 首页 · 放学后封面** | `VOL. 01 / 2026 · 冬号` 的漫画杂志式封面：`QISH 的放学后！` 大标题、问候与简介、`翻开日志` / `先认识我一下` 两个入口；右侧是带欢迎气泡的梓。 | [纯黑主题](screenshots/hero-dark.jpg) · [纯白主题](screenshots/hero-light.jpg) |
| **02 关于我 · ABOUT ME** | 「你好，我是 QISH。」：一张作者档案卡（圆形 Q 标志、`ovo` 贴纸、资料行、GitHub / bilibili / QISH 小站链接）与三个小章节：动画与漫画、游戏与音乐、代码与折腾。 | [关于我 · 黑](screenshots/about-dark.jpg) · [关于我 · 白](screenshots/about-light.jpg) |
| **03 日志 · JOURNAL** | 四篇首批日志，以浅彩漫画分镜卡片排成主推 + 两则侧栏 + 底部宽卡；点「翻开这一页」在纸页式阅读弹窗里看全文。 | [日志](screenshots/journal-light.jpg) · [阅读弹窗](screenshots/post-dialog-light.jpg) |
| **04 图片分区 · SNAPSHOTS** | 空状态是一组漫画相框插画；导入后是照片墙，带数量、添加、删除、清空。 | [空状态](screenshots/snapshots-empty-light.jpg) · [照片墙](screenshots/snapshots-light.jpg) · [大图](screenshots/photo-lightbox.jpg) |
| **本回完 · 页脚** | 「放学后见。」结束卡、站点导航、社交链接、本站说明与 2010s web badge。 | [页尾](screenshots/endcard-light.jpg) |

## 四篇首批日志

这四篇是按已知信息写的**示例首批文章**，不是虚构的真实事件记录；日期、标题、摘要和正文都可以直接在 [index.html](index.html) 中修改。

| 序号 | 标题 | 主题 |
| --- | --- | --- |
| 01 | 放学后，重新开张。 | 改版随笔：博客的新衣服与看板娘梓 |
| 02 | 追番表，为什么总是越记越长？ | 动画 / 追番：像攒零食一样攒列表 |
| 03 | 做了一个四键音游，然后自己先玩上头了。 | 游戏 / 音游：Rhythm 4K 的音符、判定与手感 |
| 04 | 聊天室、合成大千世，还有一堆小玩意。 | 折腾 / 项目：追番表、聊天室、合成大千世与旧站项目页 |

改文章时：在 `index.html` 里找到对应 `<article class="post-card" data-title="…" data-meta="…">` 修改卡片标题、摘要和日期；全文在紧跟着的 `<template id="post-pN">…</template>` 中。阅读弹窗、关闭按钮、Esc、点击遮罩和焦点归还都不用改。

## 互动速查

| 操作 | 效果 |
| --- | --- |
| 右上角「白 / 黑」 | 整站背景在纯白 / 纯黑之间切换；选择记入本机 `localStorage`，刷新后保留 |
| 在首页移动鼠标 | 梓的视线、头部会朝光标方向微微跟随；重心和呼吸继续轻轻摆动 |
| 点击「眨一下眼」或点她的分镜区域 | 完整闭合再睁开一次（只有两个整帧，不做半睁中间态） |
| 点击顶部「01 / 02 / 03 / 04」 | 平滑定位到对应区块；固定页眉下保留滚动余量；移动端点完后自动收起菜单 |
| 点日志「翻开这一页」 | 打开原生 `<dialog>` 阅读全文；Esc、右上角关闭按钮或点击遮罩都能关闭，焦点回到原按钮 |
| 图片分区「选择照片 / 添加照片 / 继续添加照片」 | 打开系统文件选择器，可多选；首次空状态整块区域都可以点击 |
| 把照片拖入图片分区 | 出现「松手，把照片放进相册！」遮罩，松手后导入 |
| 点击缩略图 | 打开大图查看器；← → 键 / 两侧按钮循环切换；Esc、关闭按钮或遮罩关闭 |
| 缩略图 × / 大图「从相册移除」 | 从本机相册删除对应照片；在大图里删除会自动接上下一张或关闭 |
| 「清空相册」 | 弹出确认，确认后清空当前浏览器里的全部照片并回到空状态 |
| 移动端右上角菜单 | 展开 / 收起导航；打开时焦点进入导航并锁定滚动，Esc 关闭并归还焦点 |

相册支持 JPG、PNG、WebP、GIF、AVIF、BMP；单张不超过 20 MB、最多 60 张。导入时会先尝试解码，损坏或不支持的格式会被跳过并提示；超过 60 张时只导入剩余名额。浏览器若禁用 IndexedDB，照片仍可在本次打开期间查看，但刷新后会消失，页面会给出相应提示。

系统开启「减少动态效果（prefers-reduced-motion）」时：梓的待机摆动、呼吸、自动轻摆、跑马灯、入场显现与光标跟随停用；页面内容直接全部可见，手动按钮、主题、文章与相册仍然可用。

## 2010s 视觉与实现说明

- **两个纯色底**：`html[data-theme="dark"]` / `html[data-theme="light"]` 切换 CSS 自定义属性；`<head>` 内联脚本在首屏绘制前读取 `qish-blog-theme`。`body`、首页、关于我、日志、图片分区、结束卡与页脚各区块自身 `background-color` 严格为 `rgb(0, 0, 0)` 或 `rgb(255, 255, 255)`，不靠滤镜或整页蒙层；大区块自身 `background-image: none`。彩色漫画卡片与梓的分镜保持各自的固定浅彩，卡内文字使用固定墨色，不随主题反白。同步更新 `theme-color` 与 `color-scheme`。
- **字体**：只使用本机已安装字体的 CSS 字体栈——Noto Sans SC（粗黑展示与大标题）、Noto Serif SC（阅读正文）、Bahnschrift / Arial Black（数字与英文字标）、Cascadia Mono / Consolas（小标签）、Noto Sans JP（装饰假名）、楷体（手写署名）。不打包、不下载字体。
- **漫画元素**：粗描边 `2–3px`、偏移硬阴影、网点径向渐变、放射重复锥形渐变、胶带纸片、斜贴纸、对话气泡、章节编号（01–04）、页角星号与 `— 本回完 —`。`styles.css` 是按本版设计直接重写的新样式系统。
- **Live2D**：模型仍为 `model/SingleEye.moc3`（928 × 2804 画布、13 个画元、4 张 4096² 贴图）。PIXI 以 2× 分辨率渲染在透明画布上；停用运行库的自动眨眼、自动呼吸和动作播放，改由 `app.js` 的 `beforeModelUpdate` 更新已验证的安全参数范围：待机身体重心 Z 约 ±1.55°、呼吸约 0.46–0.75、头部小范围微动。仅写入右眼的 `ParamEyeROpen`、`ParamEyeBallX/Y`、`ParamEyeBallRX/RY`；没有写入任何左眼通道；眨眼只在 `1` 与 `0` 两个整帧间切换。
- **图片分区**：原生文件输入 + 点击 / 键盘 / 拖拽；`URL.createObjectURL` 即时预览原图；IndexedDB 数据库 `qish-after-school-gallery`，对象仓库 `photos`，以 Blob 存储原图；原生 `<dialog>` 作为查看器，带循环、焦点归还、滚动锁和方向键切换。
- **无障碍**：语义化标题与分区、跳到主要内容链接、键盘可见焦点、主题按钮 `aria-pressed` 与 `aria-label`、移动菜单 `aria-expanded` / 焦点管理、对话框标签、导入状态 `aria-busy` / `role="status"`、图片大图替代文本、`prefers-reduced-motion` 支持与触屏目标尺寸。
- **纯静态**：没有构建、包管理器或服务端；上传整个文件夹到任意静态服务即可。相册完全在浏览器内工作，不需要也不包含上传接口。

## 内容来源与可编辑的地方

- 信息取自你提供的 `QISH.github.io-main`（QISH 小站）与公开的 GitHub 资料：网名 **QISH**、口头禅 **ovo**、喜欢动画 / 漫画 / 游戏 / 音乐、旧站上的追番表、Rhythm 4K、聊天室、合成大千世等页面。旧站头像（蓝发动漫头像）没有使用；作者卡用圆形 Q 标志与 `ovo` 贴纸，避免与梓的深灰发形象混淆。
- 社交 / 项目链接：GitHub <https://github.com/elibertoandres49-oss/QISH.github.io>、bilibili <https://space.bilibili.com/594604605>、QISH 小站项目页 <https://elibertoandres49-oss.github.io/QISH.github.io/projects.html>（旧站既有）。这些链接在新窗口打开并带 `rel="noopener noreferrer"`。
- **没有编造**真实姓名、生日、学校、职业、住址、私人邮箱或具体最喜欢的番剧名。资料行的「二次元住民 / 业余开发者」「属性：动画宅 · 游戏玩家」是对已知兴趣的轻量概括；若你想改措辞，直接编辑 `index.html` 的 `.profile-card` 与 `.about-body`。
- 四篇日志是首批示例文案，可替换或增删；步骤见上文「四篇首批日志」。
- 社交链接集中在 `.about .profile-social`、`.footer-col` 与 `post-p4` 模板中；改一处时建议三处同步。

## 目录结构

```text
qish-after-school/
├─ index.html                 单页 HTML：封面 / 关于我 / 四篇日志 / 图片分区 / 结束卡 / 页脚 / 两个 dialog
├─ styles.css                 2010s 漫画杂志风视觉系统、双纯色主题、相册、阅读弹窗、响应式与减弱动效
├─ app.js                     Live2D 看板娘、主题记忆、导航、文章弹窗、相册（IndexedDB）与拖拽
├─ serve_site.py              仅回环的本地静态服务（Python 标准库）
├─ start_site.bat             Windows 双击启动脚本
├─ .nojekyll                  GitHub Pages 静态托管标记
├─ README.md                  本文件
├─ QA_REPORT.md               交付前浏览器验证摘要
├─ qa-report.json             134 项自动检查的合并原始结果（本地 98 + 线上 36）
├─ NOTICES.md                 第三方运行库、模型来源与隐私说明
├─ assets/
│  └─ og-cover.jpg            1200 × 750 社交分享封面（由纯黑主题首页生成）
├─ screenshots/               17 张双主题、日志、相册、移动端预览（JPG；其中的测试照片不在站点预置）
├─ model/
│  ├─ SingleEye.model3.json
│  ├─ SingleEye.moc3
│  ├─ SingleEye.cdi3.json
│  ├─ SingleEye.idle.motion3.json / blink / nod / shake
│  └─ SingleEye.4096/texture_00…03.png
└─ vendor/
   ├─ live2dcubismcore.min.js
   ├─ pixi.min.js
   └─ pixi-live2d-display-cubism4.min.js
```

## 验证摘要

交付前在真实 Microsoft Edge（Headless、Chromium、WebGL 2 via SwiftShader）上跑了两套 Playwright 测试：本地随机回环端口静态服务上的 **98 项**，以及部署后对公开 HTTPS 地址的 **36 项**线上冒烟。合并 **134 / 134 项通过**，`failed = []`。

| 套件 | 数量 | 覆盖 |
| --- | --- | --- |
| 本地浏览器 QA `qa/qish_blog_qa.py` | **98 / 98** | 新版身份与风格、梓的轻量定位、真实 Live2D 光标 / 眨眼 / 呼吸轻摆 / 仅右眼通道、黑白主题精确色值与对比度、设置刷新持久化、四篇日志 dialog（Esc / 关闭按钮 / 遮罩 / 焦点归还）、完整相册流程（导入、拖拽、格式拒绝、大图、循环、删除、刷新持久化、清空、移动端两列）、多视口响应式、减弱动效、无外链 / 无错误 |
| 线上 HTTPS 冒烟 `qa/qish_live_smoke.py` | **36 / 36** | 公开页面 200 与 `qish-blog-v1`、线上模型与梓跟随、纯白切换及刷新保留、四篇日志弹窗与焦点、线上相册导入 / 刷新持久化 / 大图 / 清空、资源全部 < 400、无外链无错误、390 × 844 移动端菜单 / 阅读弹窗 / 相册 / 大图 |

关键实测：

- 黑 / 白两套主题下，`body`、首页、关于我、日志、图片分区、结束卡、页脚的 `background-color` 分别严格为 `rgb(0, 0, 0)` / `rgb(255, 255, 255)`，且这些元素自身的 `background-image` 为 `none`。8 组关键正文对比度最低分别为 6.67 : 1（黑）与 5.27 : 1（白），均 ≥ 4.5 : 1。
- 梓的指针跟随实测：光标右上 → 视线 / 头部正向（`gx≈+0.055`、`hx≈+1.03`）；光标左下 → 负向（`gx≈−0.050`、`hx≈−1.31`）。`only right-eye` 检查确认从未写入任何左眼参数；两次眨眼采样集合都是 `[0, 1]`。待机 `ParamBodyAngleZ` 约 −1.21…+1.55，`ParamBodyAngleX` −0.56…+0.72，`ParamBreath` 0.46…0.75。
- 四篇日志分别通过 Esc、关闭按钮、遮罩点击、关闭按钮四条真实路径关闭，背景滚动锁解除、焦点回到各自「翻开这一页」按钮；第四篇正文链接到 QISH 小站项目页。
- 相册实测：真实系统文件选择器一次导入 3 张（JPG / PNG / WebP），顺序为最新在前，缩略图全部解码；删除一张后 reload 仍剩 2 张；拖放 `dropped-memory.jpg` 成功；`.txt` 被拒绝且无部分入库；大图里删除会接下一张并进入单图模式；清空后 reload 仍为空。索引数据库名为 `qish-after-school-gallery`。
- 响应式：1920×1080、1440×900、1280×720、1180×800、1024×768、920×768、768×1024、390×844、320×640 均无横向溢出；1440 及以上的桌面头部、标题与工具栏不重叠；390 手机标题 / 导语不越出文案列，320 紧凑屏保留双色点主题开关与可读菜单。
- 全程无外部网络请求（照片只用 `blob:` 本地对象 URL）；无 `pageerror` / `console.error` / 失败请求。减少动态效果模式下 `bx = by = bz = 0`、`breath = 0.46`、26 / 26 个 `data-reveal` 内容立即显示、跑马灯无动画。
- 线上最终 HTTPS 地址 <https://elibertoandres49-oss.github.io/yoru-observatory/> 的 36 项冒烟全部通过，页面标题为「QISH 的放学后 · 个人博客」、`site-version = qish-blog-v1`，公开 HTML、脚本、模型、贴图与运行库全部加载成功；移动端 390 × 844 的菜单、主题、文章与相册同样通过。

完整记录见 [QA_REPORT.md](QA_REPORT.md)；逐项原始结果见 [qa-report.json](qa-report.json)。

### 复现

在工作区根目录：

```powershell
python qa\qish_blog_qa.py        # 本地随机回环端口 + 截图 → qa/qish_blog_qa/report.json
python qa\qish_live_smoke.py     # 公开 HTTPS 地址 → qa/qish_blog_qa/live_report.json
```

## 部署

这是纯静态站点，全部资源都是相对路径，可直接部署到 GitHub Pages、Cloudflare Pages、Netlify 或任意 Nginx / Apache 静态目录（根目录或子目录均可）。当前线上版本仍托管在原来的公开网址：

<https://elibertoandres49-oss.github.io/yoru-observatory/>

仓库：<https://github.com/elibertoandres49-oss/yoru-observatory>（仓库名沿用首轮部署以保持网址不变；站内内容已是 QISH 的个人博客）。服务器需能正常返回 `.moc3` 与 `.json` 静态文件，并保持目录大小写和文件名不变。用户导入的照片不经过服务器，无需后端或数据库。

## 说明

「梓」是你为这一版 Live2D 看板娘指定的名字；页面里她的对白与身份仅是按你的要求写的轻量展示包装，不代表对原角色模型的官方命名或授权声明。「QISH 小站」旧站与其中项目的权利归各自权利人；本站只作个人博客展示与链接。第三方组件、模型来源与隐私说明见 [NOTICES.md](NOTICES.md)。
