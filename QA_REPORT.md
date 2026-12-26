# QA 报告 · QISHの窝 v4（黑白漫画墙 + Bangumi 番剧架 + 移除日志）

- **验证日期**：2026-12-26
- **验证对象**：`qish-nest/`（本地随机回环端口静态服务），以及部署后的公开 HTTPS 地址
- **浏览器**：Microsoft Edge（Chromium，Headless），WebGL 2 via SwiftShader；Playwright 驱动
- **结果**：**134 / 134 项自动检查通过**，`failed = []`
  - 本地 QA `qa/qish_nest_qa.py`：**97 / 97**
  - 线上 HTTPS 冒烟 `qa/qish_nest_live.py`：**37 / 37**（<https://elibertoandres49-oss.github.io/yoru-observatory/>）
- **合并原始数据**：[qa-report.json](qa-report.json)（`suites.local_browser_qa`、`suites.live_https_smoke`）
- **预览**：`screenshots/` 19 张 JPG、`assets/og-cover.jpg` 由 `qa/capture_qish_nest_previews.py` 从实际页面生成；预览中的相册测试图为 Pillow 夹具，番剧封面与收藏为 QA 搜索后留下的演示状态

## 1. 品牌、结构、移除日志

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 站点名字 | `<title>QISHの窝 · 个人博客</title>`；`meta site-version=qish-nest-v2`；页眉品牌文字 `QISHの窝`；页脚与 `og:site_name` 同步 | 通过 |
| 首屏 H1 | `QISHの窝!`：`QISH` + 粉色 `の` + 带青蓝偏移阴影的 `窝` + 星号 / 粉色叹号；可见文本为 `QISH の 窝 ★ !`，包含 QISH / の / 窝 | 通过 |
| 首屏文案 | 「你好，我是 QISH。这里是我的二次元小窝。」；说明里提到番剧收藏架、小爱好与放学后心情；CTA 改为「去番剧架翻翻」（`#bangumi`）与「先认识我一下」（`#about`） | 通过 |
| 品牌出现 | 初始页面正文出现 `QISHの窝` 12 次（品牌、H1、跑马灯、关于我、页尾）；不再出现 `QISH 的放学后`；页面里仍保留 3 处「梓」（看板标签 / 贴纸 / 页脚） | 通过 |
| 日志移除 | `main > section[id]` 精确为 `home / about / bangumi / gallery`；`#journal`、`.post-card`、`[data-open-post]`、`#post-dialog` 全部不存在；`body.innerText` 不含「日志」；`app.js` 中 `postDialog` / `openPost` / `data-open-post` 计数为 0 | 通过 |
| 导航 / 页脚 | 主导航 `首页 / 关于我 / 番剧 / 图片`；页脚四项为 `封面 / 关于我 / 番剧架 / 图片分区`；点击导航在固定页眉下方正确落点 | 通过 |
| 关于我 | 保留 QISH 作者档案卡（Q 标志、`ovo`、动画宅 · 游戏玩家、GitHub / bilibili / QISH 小站）与三章节；文案提到 QISHの窝 是自己的放学后基地 | 通过 |
| 首页 / 页尾更新 | 跑马灯含 `QISHの窝`、`NEW: 番剧架开张 · 收藏来自 Bangumi`；结束卡标题为「窝里见。」，页脚 © 2026 QISH · QISHの窝 | 通过（截图复核） |
| Live2D 看板娘称谓 | 仍为「看板娘 梓」「只负责打招呼」，无角色档案 / 观测台 / 手稿 / 配色栏目；欢迎语气泡为「欢迎回来～今天也来窝里坐坐吧！」 | 通过 |

## 2. 黑白漫画墙（流动背景）

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| DOM 与可访问性 | 固定层 `#manga-wall` 在 `body` 内容最前；`aria-hidden="true"`，`pointer-events:none`，`user-select:none`；`wall-symbols` 宽高 0、隐藏 | 通过 |
| 规模 | 6 个 `.wall-row`、6 条 `.wall-track`、12 个 `.wall-group`、**96 个 `.wall-panel`**；每组 8 格；每行两份组实测宽度差 ≤ 0.0002px（A 组 / B 组内容一致） | 通过 |
| 动画 | 6 条轨道 `animation-name: wall-drift`、`animation-play-state: running`；方向数组 `normal / reverse / normal / reverse / normal / reverse`；首次与 650ms 后读取 Computed transform，**6 / 6 行发生位移**，示例 `matrix(1,0,0,1,-60.3062,0)` | 通过 |
| 无缝与周期 | 每行两位一体 `.wall-group` 等宽，轨道从 0 → -50% 循环；`--wall-dur` 为 84s / 92s / 98s / 106s / 120s / 126s；整体容器 `rotate(-1.2deg) scale(1.03)` | 通过（计算复核） |
| 墨色 / 主题 | 黑主题墙色 `rgba(255,255,255,0.17)`；白主题墙色 `rgba(17,13,26,0.12)`；切换时即时变化并随刷新保留；墙面只用 `currentColor` 与 `var(--t-bg)` 的原创 SVG，无外部图片 | 通过 |
| 图层次序 | 墙固定 `z-index:1`；各 section 背景在其下，正文包装层（hero-grid、各 `.container`、endcard、footer 内容）`z-index:2` 在其上；`.hero` 取消 `isolation` 避免整层被盖；`.marquee` 保持自身在墙上方 | 通过（截图 + 计算样式） |
| 基底纯色 | `body / #home / #about / #bangumi / #gallery / .endcard / .site-footer` 自身 `background-color` 在暗色全为 `rgb(0, 0, 0)`、亮色全为 `rgb(255, 255, 255)`，`background-image:none` | 通过 |
| 叠墨可读性 | 9 组关键文字：纯底最低 10.69:1（黑）/ 7.64:1（白）；把同透明度墙墨叠在纯底后的最坏情况最低 **7.17:1（黑）/ 5.91:1（白）**；辅助文字加主题底色光晕 | 通过 |
| 减弱动效 | `prefers-reduced-motion: reduce`：所有 `.wall-track` `animation-name:none`，但 96 个节点仍存在（静态壁纸）；页面其余动效也按原规则停用 | 通过 |
| 手机 / 平板 | 390 × 844、320 × 640、600 × 900、768 × 1024 等均 96 个节点、无横向溢出、墙面延伸覆盖页面；在 1440 的截图中可见多排漫画分镜从文字后方流过 | 通过 |

## 3. Bangumi 番剧架

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 初始状态（全新浏览器配置） | 计数 `00`；空状态 TV 可见；网格 / 清空按钮隐藏；`window.__QISH_BANGUMI__.shelf=[]`；**初始加载没有发任何外部请求** | 通过 |
| 真实搜索 API | 点快捷词「孤独摇滚」：`POST api.bgm.tv/v0/search/subjects?limit=12&offset=0`，body `{keyword:'孤独摇滚',sort:'match',filter:{type:[2],nsfw:false}}`；结果 12 条，首条 id 328609「孤独摇滚！」；顶端提示「找到 19 部动画 · 正在看第 1–12 部」 | 通过 |
| 过滤与结果卡 | 仅 `type===2` 动画条目；标题、原名、年份 / 集数显示；标题链接为 `https://bgm.tv/subject/{numeric id}`，`target=_blank`、`rel=noopener noreferrer`；无注入（远程文本用 `textContent`，id 用数字校验） | 通过 |
| 封面解码 | 前 5 张结果封面 `https://lain.bgm.tv/r/400/...` 全部 `complete && naturalWidth>0`（400px 宽）；加载失败会露出彩色首字占位 `.anime-fallback` | 通过 |
| 添加到本机收藏 | 点「＋ 收藏」→ 架子计数 `01`、卡片标题「孤独摇滚！」、本地键 `qish-bangumi-shelf-v1` 数组长度 1、id 328609；按钮变「★ 已收藏」`aria-pressed=true` `.is-added`；toast「已把「孤独摇滚！」放进番剧架」 | 通过 |
| 顺序与移除 | 再收藏第 2 条后计数 `02`，新收藏排第一；点本机卡片 × 后回到 `01`，本地存储 1 条，搜索区对应按钮回到「＋ 收藏」`.is-added` 移除 | 通过 |
| 手动搜索 / 翻页 | 输入「命运石之门」提交：首条「命运石之门」（id 10380）；`再翻一批 →` 后提示「找到 52 部动画 · 正在看第 13–24 部」，结果 id 与第一页不同 | 通过 |
| 刷新持久化 | reload 后：架子计数 `01`、标题「孤独摇滚！」、本地键仍 1 条、封面仍成功解码；搜索区回到默认提示，旧搜索 / 结果清空；主题仍为暗 | 通过 |
| 清空 | 点击「清空本机番剧架」→ 接受 confirm → 架子 `00`、空状态可见、`qish-bangumi-shelf-v1` 不存在；reload 后仍为空 | 通过 |
| 本地空搜索 | 输入空词提交 → 提示「先输入一部番的名字，再搜索。」并把焦点还给输入框，不发起请求 | 通过 |
| 网络边界 | 桌面 Bangumi 流程 + 移动流程：外部请求仅有 `https://api.bgm.tv/...` 与 `https://lain.bgm.tv/...`（及页面里作为链接的 bgm.tv，无自动请求）；API 响应全部 200；无 `requestfailed` / `pageerror` / `console.error` | 通过 |
| 移动端 | 390 × 844：搜索「命运石之门」得 12 张卡、两列排列、无横向溢出；点第一张收藏后计数 `01`、架子上出现该卡；空状态、搜索台、收藏架排布截图复核通过 | 通过 |

## 4. 主题、Live2D、相册回归

| 范围 | 关键实测 | 结果 |
| --- | --- | --- |
| 黑 / 白主题 | 默认 `data-theme=dark`、白黑按钮 `aria-pressed` 正确、`theme-color=#000000`；点白后 `light`、`#ffffff`、`localStorage["qish-blog-theme"]="light"` 同步；深滚至关于我 / 番剧架时切换同样即时；reload 后仍白且墙墨保持浅墨（`<head>` 内联恢复脚本沿用上一版） | 通过 |
| 梓 · 真实模型 | 928 × 2804、13 个画元、1 个 canvas；`PIXI` 逻辑尺寸随舞台响应；加载控制台无错误 | 通过 |
| 梓 · 跟随 | 光标右上：`gx≈+0.05, gy≈+0.04, hx≈+0.70, hy≈+0.84`；左下：`gx≈−0.04, gy≈−0.08, hx≈−1.07, hy≈−1.00`；方向正确 | 通过 |
| 梓 · 通道与眨眼 | `ParamEyeBallX/RX` 与 `applied.gx`、`Y/RY` 与 `gy` 逐值一致；写入集合无 `ParamEyeL*` / `ParamEyeBallL*`；点按钮采样的 `eye` 集合仅 `[0,1]` 且末值 1 | 通过 |
| 梓 · 待机 | `ParamBodyAngleZ −1.21…+1.55`、`X −0.56…+0.72`、`ParamBreath 0.46…0.75`；被漫画墙背景包围时仍正常持续 | 通过 |
| 梓 · 减弱动效 | `bx=by=bz=0`、`breath=0.46`、指针不改变 `gx/gy/hx`；手动按钮仍可用（沿用且本次复测） | 通过 |
| 相册 · 空状态 | 全新配置 `00`、空状态可见、IndexedDB `persistent=true`；黑色空状态截图复核 | 通过 |
| 相册 · 导入 | 系统文件选择器一次导入 night-walk.jpg / window-light.png / sea-at-dusk.webp；计数 `03`；顺序最新在前；3 / 3 缩略图解码；类型接受 JPG/PNG/WebP 等 | 通过 |
| 相册 · 灯箱与循环 | 点首张：`<dialog>` 打开，`01 / 03`、标题 `sea-at-dusk.webp`、副标题含 `1800 × 1200 px`、焦点到关闭按钮、`body.modal-open`；`→` 到 window-light.png；下一张按钮到 night-walk.jpg；再 `→` 回到 `01 / 03` | 通过 |
| 相册 · 关闭 / 删除 / 清空 | Esc 关闭并露出页面、移除 `window-light.png` 后剩 2 张与 toast；reload 后仍 2 张；大图内删除后接下一张（night-walk.jpg）进入单图模式 `01 / 01`；`.txt` 导入被拒绝且仍 1 张；确认清空后为空、焦点到「选择照片」；reload 后仍空 | 通过 |
| 相册 · 移动端 | 390 × 844 导入两张后 2 列（左 30 / 200 CSS px）、缩略图解码；点大图能打开并完整落在视口，关闭按钮可用；初始相册空状态截图复核 | 通过 |

## 5. 响应式、导航、错误 / 网络

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 视口矩阵 | 1920×1080、1440×900、1280×720、1180×800、1024×768、920×768、768×1024、600×900、390×844、320×640 | 全部通过 |
| 溢出 / 头部 / 标题 | 每个视口 `scrollWidth <= innerWidth`；`brand.right < tools.left`；`.hero-copy` 子元素无右溢；`#hero-title` 的 right ≤ copy right | 通过 |
| 标题宽度实测 | 1920：694 / 694；1440：646 / 646；1280：574 / 574；1180：529 / 529；1024：470 / 470；920：420 / 420；768：680 / 680；600：564 / 564；390：354 / 354；320：290 / 290（标题宽 / 文案列宽，CSS px） | 通过 |
| 移动菜单 | 390 × 844 点菜单：`nav-open`、`aria-expanded=true`、`#site-nav visibility:visible`、焦点到首页导航项、`body overflow:hidden`；Esc 关闭并还焦点给按钮；点「番剧」关闭菜单、active 正确、落点在 68px 页眉下；320px 菜单同样打开 | 通过 |
| 平板 | 768 × 1024：单列首屏（hero 高约 1274px）、标题与面板完整；平板截图 `tablet-hero-dark.jpg` 复核 | 通过 |
| 错误与失败请求 | 本地桌面主题 / Live2D、Bangumi 搜索、相册、手机流程、线上桌面与移动：`pageerror` 0、`console.error` 0、`requestfailed` 0 | 通过 |
| 外链边界 | 本地桌面初次加载外部请求 0；Bangumi 使用后只有 API / 封面；线上 `external=13` 全部在允许列表；音乐 / 视频 / 字体 / 跟踪均未出现 | 通过 |
| 减少动效 | 22 / 22 个 `data-reveal` 内容立即显示；marquee / wall 动画 none；梓自动运动停止；手动操作与文章 / 番剧 / 相册逻辑仍可用 | 通过 |

## 6. 线上 HTTPS 部署验证（37 / 37）

在 GitHub Pages 构建 `built`、公开 HTML 含 `qish-nest-v2` 后，用真实 Edge 打开 <https://elibertoandres49-oss.github.io/yoru-observatory/>：

| 范围 | 实测 | 结果 |
| --- | --- | --- |
| 公开页面 | HTTP 200、HTTPS；标题 `QISHの窝 · 个人博客`；`site-version=qish-nest-v2`；品牌 `QISHの窝`；H1 含 QISH / の / 窝 | 通过 |
| 线上结构 / 日志移除 | 四区块 `home / about / bangumi / gallery`，导航 `首页 / 关于我 / 番剧 / 图片`，`#journal` 与日志按钮 / 弹窗均不存在 | 通过 |
| 线上漫画墙 | 6 行 / 6 轨 / 96 格，`animationName=wall-drift`、6 / 6 `running`；650ms 后 6 / 6 行 transform 改变；aria-hidden=true；黑主题墨色 `rgba(255,255,255,0.17)` | 通过 |
| 线上模型 / 梓 | 928 × 2804、13 画元、1 canvas 就绪；右上跟随 `gx≈+0.04, gy≈+0.04, hx≈+0.72, hy≈+0.43`，左下 `gx≈−0.03, gy≈−0.08, hx≈−0.79, hy≈−1.22`；眨眼 `[0,1]` | 通过 |
| 线上主题 | 初始黑：七表面均 `rgb(0,0,0)`；点白：七表面 `rgb(255,255,255)`、meta / 存储同步、墙墨切到 `rgba(17,13,26,0.12)`；reload 后仍白且墙墨仍浅墨 | 通过 |
| 线上 Bangumi | 空架 `00`；初始外部请求 0；搜「孤独摇滚」得 12 条、首条「孤独摇滚！」、提示含「找到 19 部动画」；前 5 张封面来自 `https://lain.bgm.tv/` 且 `naturalWidth>0`；点收藏后 `01` / 名称 / 本地键与 id 328609 正确；reload 保留；清空 / reload 为空；13 个外部响应全 200 | 通过 |
| 线上相册 | 空状态 `00`；导入 2 张 → `02`，顺序 `window-light.png`、`night-walk.jpg`，缩略图均解码；reload 照片仍在；大图 `01 / 02` + `→` 到 `02 / 02`、Esc 关闭；清空 / reload 为空 | 通过 |
| 线上移动 390 × 844 | 标题宽 354 ≤ 文案 354，`sw=390`，无溢出，墙 96，模型就绪；菜单展开焦点入导航并锁滚动，文字导航无「日志」；点「番剧」关闭菜单，主题切换白；搜「命运石之门」得 12 条 2 列、点第一张收藏成功；相册导入 2 张两列、缩略图解码、大图完整落在视口；外部只有 Bangumi 域、无失败 / 错误 | 通过 |
| 线上资源 | 桌面全流程累计 78 个本站响应（模型 / vendor 60 个）全部 < 400；无 `pageerror` / `console.error` / `requestfailed`；公开首页、CSS、JS、模型、纹理与 vendor 均成功 | 通过 |

## 7. 复现

```powershell
python qa\qish_nest_qa.py          # 本地：qa/qish_nest_qa/report.json
python qa\qish_nest_live.py        # 公开 HTTPS：qa/qish_nest_qa/live_report.json
python qa\merge_qish_nest_report.py
python qa\capture_qish_nest_previews.py
```

`qa-report.json` 的 `summary = {passed:134,total:134,failed:[]}`；`suites.local_browser_qa` 97 项、`suites.live_https_smoke` 37 项。

## 8. 范围与说明

- 本次重点是改版验收：更名 `QISHの窝`、黑白漫画墙、Bangumi 番剧架、删除日志、保留主题 / 梓 / 相册。没有修改 `model/` 与 `vendor/` 文件，也未重新训练或替换模型。
- Bangumi 搜索与封面是**联网功能**；测试使用真实公共 API 与真实封面，响应内容与总数（如搜索时的 19 / 52 部）会随 Bangumi 数据变化。API 不可用时页面显示错误提示，但已在本机保存的列表仍可读取、移除、清空；封面加载失败有首字占位。
- 本机番剧架是**浏览器本地收藏**，不是 Bangumi 登录或账号同步；换设备 / 浏览器 / 域名不会带走收藏。数据最多 300 部，单次搜索浏览最多前 60 条。
- 黑白漫画墙是原创 SVG 装饰（不是扫描或搬运任何漫画原作）；全部墙内文字、画面与原创线稿属于本站展示设计。预览截图中的 Bangumi 封面、标题及评分等资料权利属于原权利人，仅用于展示功能。
- 自动化主要在 Chromium / Edge Headless + SwiftShader 上完成；未在 Safari / Firefox / 真实手机逐项人工验收。相册仍是本地浏览器功能，无上传 / 云备份。
- 第三方许可、模型来源、演示素材与隐私边界详见 [NOTICES.md](NOTICES.md)。
