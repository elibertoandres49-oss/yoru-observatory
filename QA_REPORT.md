# QA 报告 · QISHの窝 v5（用户漫画素材流动墙 + 全站黑白漫画 UI）

- **验证日期**：2026-12-26
- **验证对象**：`qish-nest/`（本地随机回环端口静态服务），以及公开 GitHub Pages HTTPS 地址
- **浏览器**：Microsoft Edge（Chromium，Headless），WebGL 2 via SwiftShader；Playwright 驱动
- **结果**：**141 / 141 项自动检查通过**，`failed = []`
  - 本地 QA `qa/qish_nest_qa.py`：**102 / 102**
  - 线上 HTTPS 冒烟 `qa/qish_nest_live.py`：**39 / 39**（<https://elibertoandres49-oss.github.io/yoru-observatory/>）
- **合并数据**：[qa-report.json](qa-report.json)（`suites.local_browser_qa`、`suites.live_https_smoke`）
- **构建标记**：`qish-nest-v3`
- **预览**：`screenshots/` 19 张 JPG 与 `assets/og-cover.jpg` 由 `qa/capture_qish_nest_previews.py` 在最终界面上重新生成；全部是灰度画面

## 1. 背景漫画墙：改用 ZIP 内的 36 张漫画页拼

素材源：用户指定的 `A:\qq\5821948a5f6b9a4f93e6c575.zip`（37 个条目 = 1 目录 + 36 张 JPEG；800px 左右宽、约 1160px 高、L 灰度）。处理脚本 `qa/build_manga_wall_assets.py` 只从 ZIP 成员读取，不把原 ZIP 复制进站点。

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 素材统计 | 36 张源页、共检测 89 个横向分镜内容带；从中均匀选择 **48 块**（覆盖全部 36 页，其中 12 页取第二块）；输出 `wall-01.webp` … `wall-48.webp` | 通过 |
| 裁切与输出 | 以整行墨迹 < 2.5% 的连续白带作为页面自然留白；裁切 800px 全宽自然分镜带；统一缩为 720px 宽灰度 WebP，总约 4.14 MB；`qa/manga_wall_assets/manifest.json` 记录源文件 UUID、裁切坐标、输出尺寸，`tiles_contact.jpg` 为裁切总览；抽看的 `wall-01 … wall-48` 均为完整可辨的漫画分镜，不包含空白页 / 目录 | 通过（脚本 + 预览复核） |
| 站点里的墙排布 | `wall-data.js`：`window.QISH_MANGA_WALL = { version:"qish-manga-wall-v2", images:[48 个相对路径], rows:[6 行] }`；每行 8 个不同分镜，复制成 2 个等宽 `.wall-group`，合计 **6 行 / 6 轨 / 12 组 / 96 个 `.wall-panel` / 96 个 `<img>`**；去重后只用 48 个源图，全部 `complete && naturalWidth>0` | 通过 |
| 旧矢量分镜移除 | `#manga-wall` 内 `svg,use` 数量 **0**；`app.js` 中 `wall-art-` / 旧 8 个 symbol 计数 0；旧 `buildMangaWall()` 已整体替换为读取 `QISH_MANGA_WALL` 的图片装配函数 | 通过 |
| 无缝性 | 每行两份 group 的 `getBoundingClientRect().width` 差 ≤ 0.0015px（实测 `[0.00146,0,0,0,0.00146,0]`）；轨道 `translate3d(0→−50%)` 周期等于一份 group 的宽度；每行 8 格 × 2 份重复 | 通过 |
| 流动 | 6 条 `.wall-track` `animation-name=wall-drift`、`animation-play-state=running`；方向 `normal/reverse/normal/reverse/normal/reverse`；周期 102 / 82 / 116 / 90 / 124 / 96s；等待 650ms 后 6 / 6 条轨道的 computed transform 全部变化（示例 `matrix(1,0,0,1,−60.3062,0)`） | 通过 |
| 黑白主题适配 | 白色主题：图片 `filter: grayscale(1) contrast(1.1) invert(0)`，`opacity=0.22`；黑色主题：`… invert(1)`，`opacity=0.185`。切换主题即时改变图片滤镜，reload 后保持；深滚到关于我 / 番剧架切换同样正确 | 通过 |
| 装饰 / 层级 | `#manga-wall` `aria-hidden=true`、`pointer-events:none`、`user-select:none`；固定 `z-index:1`，各 section 自身纯色背景在底、内容层 `z-index:2` 在上；`.hero` 不再 `isolation:isolate`；`.hero-grid` 等容器相对定位 | 通过 |
| 减弱动效 | `prefers-reduced-motion: reduce` 时 6 条轨道 `animation-name:none`，96 个节点仍保留（静态黑白分镜墙）；整页 22 / 22 个 data-reveal 可见；梓待机 / 指针跟随停止 | 通过 |
| 站点资源 | 墙图全部来自 `./assets/manga-wall/wall-XX.webp` 同源相对地址；初次加载外部请求 0；没有为墙请求任何 CDN / 字体 / 外链图片 | 通过 |
| 手机 / 平板 | 390 × 844、320 × 640、600 × 900、768 × 1024 均加载 96 张墙图，无横向溢出，首屏标题 / 控件不与墙后的内容发生布局冲突 | 通过 |

> 漫画页版权属于原权利人；本项目只按用户要求使用该 ZIP 的素材作为背景拼贴。详见 [NOTICES.md](NOTICES.md)。

## 2. 全站黑白 UI

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 样式表完全中性 | 本地 QA 递归遍历全部 `document.styleSheets` 的 `cssText`（含所有 `@media` 子规则），匹配 hex 与 `rgb/rgba`：没有一条非中性色；`styles.css` 中 80+ 个旧色值与 `index.html` 内联 SVG 均完成灰度归一 | 通过 |
| 主题 token | 白纸主题：`--t-accent:#565656`、`--t-pink:#4d4d4d`、`--t-yellow:#5e5e5e`、`--t-muted:#444`；黑墨主题：`--t-accent:#e8e8e8`、`--t-pink:#bcbcbc`、`--t-yellow:#e0e0e0`、`--t-muted:#c6c6c6`；kick tag 白底黑字 / 黑底白字；主按钮白主题黑底白字、黑主题白底黑字 | 通过（代码 / 截图复核） |
| 方角 / 印刷几何 | 卡片、大面板、按钮、导航、标签、搜索台、灯箱控件、头像贴纸等全部由 999px 大圆角改为 3–5px 方角 / 小圆角；主按钮、主题激活项、导航当前项为墨块反相；UI 无任何彩色强调色 | 通过（截图复核） |
| 网点纸 | `.profile-card` 灰纸 + screentone dots；`.bgm-search-block` 浅灰网点纸；深色空状态加白色网点；`.mascot-stage` 灰阶舞台 / 放射线 / 对白；灰阶漫画 TV 空状态、灰阶相册空状态插画 | 通过（截图复核） |
| 梓画布 | `#live-canvas` computed `filter = grayscale(1) contrast(1.06)`；原模型 928 × 2804、13 画元、1 canvas、右眼通道 / 眨眼 / 待机行为全部回归通过；原 `model/` 与 `vendor/` 文件未改动 | 通过 |
| Bangumi 封面 | 结果封面加载自 `lain.bgm.tv/r/400/...`，`naturalWidth>0`；computed `filter = grayscale(1) contrast(1.08)`，界面中呈黑白；卡片、标题、收藏按钮等 UI 已全部灰度 | 通过 |
| 相册照片 | 导入的彩色测试图在缩略图与大图中显示为黑白：computed `.photo-open img` 与 `#photo-dialog-img` 滤镜均为 `grayscale(1) contrast(1.04)`；原图 Blob 仍原样存入 IndexedDB；不改变用户照片数据 | 通过 |
| favicon / 内联 SVG | favicon data URI 的旧黄 / 粉编码替换为灰白 / 白；`index.html` 全部 hex 只含中性灰阶 | 通过 |
| 纯黑 / 纯白基底 | 黑色：七表面 `rgb(0,0,0)` + `background-image:none`；白色：七表面 `rgb(255,255,255)` + none；主题切换、`theme-color`、storage、深滚、reload 保持均通过 | 通过 |
| 对比度 | 9 组关键正文纯底最低黑 12.29:1 / 白 9.74:1；按各自墙图 opacity 叠上最坏纯墨后最低 **黑 7.82:1 / 白 5.76:1**；小字辅助文本带主题底色光晕 | 通过 |
| 空 / 状态颜色 | 黑白空状态、toast、搜索提示、收藏按钮已确认：toast 为反相高对比黑白胶囊，搜索按钮在浅灰纸上用黑底白字；焦点可见性无回归 | 通过（本地 / 线上流程 + 截图） |

## 3. 保留功能回归

| 范围 | 关键实测 | 结果 |
| --- | --- | --- |
| 命名 / 结构 | `QISHの窝 · 个人博客`、`site-version=qish-nest-v3`、品牌 `QISHの窝`、H1 `QISHの窝!`（`QISH の 窝 ★ !`）；四区块 `home/about/bangumi/gallery`；旧日志 `#journal`、`.post-*`、弹窗 / 模板 / JS 全部为 0；正文无「日志」 | 通过 |
| 主题 | 默认暗：7 表面 `rgb(0,0,0)`；点白：`theme=light`、`theme-color=#ffffff`、storage=light、7 表面 `rgb(255,255,255)`；深滚切换与 reload 保持；白主题墙图 `invert(0)`、暗主题 `invert(1)` | 通过 |
| 梓 · 模型 / 跟随 | 真实 928 × 2804 / 13 drawables / 1 canvas；光标右上 `gx≈+0.05, gy≈+0.04, hx≈+0.70`；左下 `gx≈−0.04, gy≈−0.08, hx≈−1.07` | 通过 |
| 梓 · 右眼 / 眨眼 / 待机 | 写入集合无 `ParamEyeL*` 或 `ParamEyeBallL*`；`ParamEyeBallX/RX`、`Y/RY` 与 applied 一致；按钮眨眼采样集合 `[0,1]`；`bz −1.21…+1.55`、`bx −0.56…+0.72`、`breath 0.46…0.75` | 通过 |
| Bangumi · 初始 / 搜索 | 全新配置空架 `00`、空 TV 可见、无外部请求；点「孤独摇滚」得 12 条，首条「孤独摇滚！」（id 328609）、提示「找到 19 部动画 · 正在看第 1–12 部」；前 5 张封面解码且为灰度；所有标题链接为 `https://bgm.tv/subject/{数字}` | 通过 |
| Bangumi · 收藏 / 转页 / 清空 | 加入第一条后 `01`、`qish-bangumi-shelf-v1` 里 1 条、按钮 `aria-pressed=true` 与「★ 已收藏」；再加一条时新的在前；移除后计数 / 本地 / 按钮三方同步；「命运石之门」翻页后提示「第 13–24 部」；清空确认后 `00`、storage null，reload 仍空；空搜索本地提示、不发请求 | 通过 |
| Bangumi · 网络边界 | 初次加载外部 0；桌面 / 手机流程中外部请求仅 `api.bgm.tv`（搜索）与 `lain.bgm.tv`（封面）；所有 API 响应 200，无失败请求；仅用 `textContent` / 校验过的数字 id 构造 DOM | 通过 |
| 相册 · 导入 / 解码 | 全新空状态 `00`；文件选择器导入 JPG / PNG / WebP 三张 → 计数 `03`、最新在前、3 / 3 缩略图解码；灰色滤镜显示；空状态 / 黑 / 白 / 灯箱截图复核 | 通过 |
| 相册 · 大图 / 删除 / 清空 | 点首张 `01 / 03 sea-at-dusk.webp`、`1800 × 1200 px`、焦点在关闭按钮、`modal-open`；→ / 按钮 / → 循环回 `01 / 03`；Esc 关闭归还焦点；删除中图后 2 张并 toast；reload 保留；大图删除后 `01 / 01 night-walk.jpg` 单图模式；`.txt` 导入拒绝且不部分入库；确认清空后空状态、焦点到「选择照片」；reload 仍空 | 通过 |
| 响应式 | 1920×1080、1440×900、1280×720、1180×800、1024×768、920×768、768×1024、600×900、390×844、320×640：无横向溢出、页眉不重叠、`QISHの窝!` 不越出列；390 菜单打开焦点入导航 / Esc 归焦 / 点番剧定位 / 主题切换 / 番剧两列 / 相册两列 / 灯箱入视口；320 头部与菜单正常 | 通过 |
| 错误 / 减弱动效 | 各上下文 `pageerror` 0、`console.error` 0、`requestfailed` 0；reduce 下 `bx=by=bz=0`、`breath=.46`、marquee / wall 动画 `none`、22/22 reveal 可见 | 通过 |

## 4. 线上 HTTPS 部署验证（39 / 39）

在 GitHub Pages 构建 `built`、公开 HTML 含 `qish-nest-v3` 后，用真实 Edge 打开 <https://elibertoandres49-oss.github.io/yoru-observatory/>：

| 范围 | 实测 | 结果 |
| --- | --- | --- |
| 公开身份 | HTTPS 200；`QISHの窝 · 个人博客`；`site-version=qish-nest-v3`；品牌 `QISHの窝`；H1 含 QISH / の / 窝 | 通过 |
| 公开漫画墙 | 6 行 / 6 轨 / 96 图；去重 48 个源图；96 / 96 完成加载；`svg,use=0`；6 / 6 行 650ms 后 transform 变化；暗主题 `grayscale(1) contrast(1.1) invert(1)` + opacity .185 | 通过 |
| 公开主题 / 梓 | 黑底七表面 `rgb(0,0,0)`；点白后 `rgb(255,255,255)`、meta / storage 同步、墙图 `invert(0)` + opacity .22；reload 仍白 / 非反相；梓 928 × 2804、1 canvas、跟随 / 眨眼 `[0,1]`；线上画布灰度滤镜包含 `grayscale(1)` | 通过 |
| 线上 Bangumi | 空架 `00`、初始外部 0；「孤独摇滚」得 12 条、首条「孤独摇滚！」、提示含 19 部；封面来自 `lain.bgm.tv`、400px 解码且 `grayscale(1)`；收藏后 01 / 名称 / 本地键 id 328609；reload 保留；清空 / reload 为空；外部 13 个响应全 200 | 通过 |
| 线上相册 | 导入两张 → `02`（window-light.png、night-walk.jpg）且解码；reload 保留；大图 `01 / 02` → `→` 到 `02 / 02`、Esc 关闭；清空 / reload 为空；原图仍存 IndexedDB、界面灰阶由 CSS 完成（本地 QA 已测滤镜） | 通过 |
| 线上移动 390 × 844 | 无溢出；96 墙图；菜单焦点 / 锁滚动 / 无日志；导航到番剧；白主题；「命运石之门」两列 12 条；收藏后架子 01；相册两列 2 张、完整解码、大图入视口；无失败 / 错误 | 通过 |
| 公开资源 / 网络 | 桌面全流程 372 个本站响应（含 96 个墙图重复请求、模型 / vendor 60 个）全部 < 400；无失败 / 页面错误；外部 13 个全部为 Bangumi API / 封面且 200 | 通过 |

## 5. 复现与范围

```powershell
python qa\build_manga_wall_assets.py     # 从 A:\qq\5821948a5f6b9a4f93e6c575.zip 生成 48 个 WebP + wall-data.js
python qa\qish_nest_qa.py                # 本地：qa/qish_nest_qa/report.json（102 项）
python qa\qish_nest_live.py              # 线上：qa/qish_nest_qa/live_report.json（39 项）
python qa\merge_qish_nest_report.py
python qa\capture_qish_nest_previews.py
```

- 验证是 Chromium / Edge Headless + SwiftShader 上的自动化与截图复核；未在 Safari / Firefox / 真机逐项人工验收。
- 背景来自用户提供的漫画页裁切；不改变、不冒充原作者的素材权利。`assets/manga-wall/` 仅包含裁切后的灰度 WebP 与排布数据，不包含原 ZIP。
- Bangumi 搜索 / 封面依赖联网，数据总量 / 名称会随服务方变化；API 不可用时显示提示，已有本机收藏仍可浏览与移除。封面失败有灰阶首字占位。
- 收藏、主题、相册都是当前浏览器本地数据（localStorage / IndexedDB）；不跨设备同步，不上传；相册原始照片数据仍是原色，黑白仅是界面显示滤镜。
- 第三方库、模型、漫画页与隐私边界详见 [NOTICES.md](NOTICES.md)。
