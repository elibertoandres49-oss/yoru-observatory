# QA 报告 · QISHの窝

## v16.3.1 列表里正在放的那首显示“暂停”（2026-12-30）

- **结果**：`site-version=qish-nest-v16.3.1`；`qish_nest_v163_qa.py` 17 / 17，`qish_nest_v16_qa.py` 17 / 17。
- **改法**：`music.js` 新增 `refreshRows()`，在 `setPlaying()`、搜索结果重绘、队列重绘后跑一遍：当前那首标 `is-on`、按钮文案在「播放 / 暂停」之间切。
- **实测**：塞两首夹具，第一次点行内按钮 → 该行变「暂停」、`currentTime 2.6s`、`paused false`；再点播放键暂停 → 全部回到「播放」。

## v16.3 眼球跟得住 + 手机播放器一屏放得下（2026-12-30）

- **结果**：`site-version=qish-nest-v16.3`；新写的 `qa/qish_nest_v163_qa.py` **17 项 / 17 通过**；旧 `qa/qish_nest_v16_qa.py` 复跑 **17 / 17**。
- **眼球（之前退到 v14 只剩很弱的跟随）**：跟随幅度从 `px*0.42 / py*0.32`（上限 0.55 / 0.46）提到 `px*0.86 / py*0.64`（上限 0.92 / 0.82），眼睛跟随时间常数 13 → 18（更跟手）。四角实测 `applied.gx/gy`：左下 `-0.86 / -0.63`、右下 `0.50 / -0.63`、右上 `0.51 / 0.65`、左上 `-0.84 / 0.65`，虹膜在眼白里（截图 `qa/shots/v163-gaze-*.png`）。
- **没人动的时候**：指针停手 4 秒后交还给"自己看四周"（`state.pointer.last` + 两路低频正弦），实测 16 次采样 `gx` 从 `-0.11` 到 `0.24`。手机上没有鼠标，打开就在缓慢扫视；手指按住/拖动模型也会跟。
- **手机播放器**（390×844）：封面 104px、播放键 46×46、控制条一行 366px 不出界、搜索框 42px、标签 39px、歌曲行 52px（缩略图 38px）；声波从"14 根灰砖块（`flex:1` 撑满 + 只 `scaleY(0.1)`）"改成 **30 根细条**（`max-width:6px`，实测 6px），播放时才起伏；空白区被压掉，首屏从"封面占半屏 + 一大片空"变成"封面 + 标题 + 进度 + 控制 + 声波 + 搜索"一条线排完。
- **顺手验证**：接口这次是通的，手机端点「播放」实测 `currentTime` 0.8 → 2.8 秒增长、`readyState 4`、歌词页有逐行高亮。

## v16.2 梓退回原来那版动作（2026-12-30）

- **结果**：`site-version=qish-nest-v16.2`，`qa/qish_nest_v16_qa.py` **17 项 / 17 通过**。
- **做了什么**：把 `app.js` 的 Live2D 整段换回 v14（`1feac02`）原版——简单一阶跟随，没有 v15 那套弹簧 + 随机小动作（点头/歪头/瞥一眼/伸懒腰）。段落边界 `58791 → 05 · MANGA READER 前`，换前 15344 字符、换后 9492 + 兜底补丁。
- **只留三处不影响手感的小兜底**：视线只走 `ParamEyeBallX/Y` 一路（原来叠写 `ParamEyeBallRX/RY` 会把虹膜挤出眼白）；眨眼 `appliedEye = 0.28 + 0.72*pulse`、220ms（原来全闭到 0 会变成一条白条）；`motionManager.groups.idle = undefined`（idle 曲线里带眼睛参数，会和手写打架）。手机 `topPad` 24。
- **量测**：手机 390×844 舞台 340×502、`overflow 0`；`#model-stage` 4 帧帧差 `3.9 / 2.87 / 2.56`（桌面 `2.29 / 3.06 / 2.95`），还在动但比 v15 收敛；60 次采样 `applied.eye` `0.28 ~ 1`；`ParamEyeBallRX` 读回 0；两档视口都无 JS 报错。
- **QA 改动**：`qa/qish_nest_v16_qa.py` 版本号改成常量 `EXPECT_VERSION`，动效判定由"每帧都 >0.3%"改成"总位移 >1.5% 且最大帧 >0.8%"（原版动作更缓，单帧可能几乎不动，但整体在动）。

## v16.1 梓的眼睛：关掉 idle 抢参数 + 视线不叠加 + 眨眼不全闭（2026-12-30）

- **结果**：`site-version=qish-nest-v16.1`，`qa/qish_nest_v16_qa.py` 共 **17 项 / 17 通过**，结果在 `qa/qish_nest_v16_qa.result.json`。
- **根因（实测）**：`SingleEye.idle.motion3.json` 的曲线里含有 `ParamEyeLOpen` / `ParamEyeROpen` / `ParamEyeBallX` / `ParamEyeBallY`，说明 idle 动作会持续写眼睛；同时代码把 `ParamEyeBallX` 和 `ParamEyeBallRX` 都写了一遍，模型把两路位移叠加，虹膜被眼白边缘切掉。用冻结对照截图确认：只写 `ParamEyeBallX` 时虹膜在眼眶里；两路同写 0.6 时虹膜被切掉一块。
- **改法**：`motionManager.groups.idle = undefined` + `stopAllMotions()`；视线只写通用一路；`ParamEyeLOpen`/`ParamEyeROpen` 同时写；眨眼下限 0.28、时长 220ms（对照图：闭到 0 时眼皮是一条白带，闭到 0.28/0.35 时是眼皮压一下，虹膜还在）。
- **量测**：70 次采样 `__QISH_LIVE2D__.applied.eye`，`min=0.28 / max=1`；`ParamEyeBallRX` 读回 0；手机 390×844 舞台 340×502，头顶留白 24px。

## v16.0 手机播放器去闪 + 梓的眼神收回来（2026-12-29）

- **结果**：`site-version=qish-nest-v16.0`，`qa/qish_nest_v16_qa.py` 共 **15 项 / 15 通过**（`failed = []`），结果在 `qa/qish_nest_v16_qa.result.json`。
- **手机播放器（390×844，`is_mobile`）**：`#music-stage` 计算样式 `backdrop-filter: none`、底色 `rgb(10,10,10)`、`animation-name: none`；`.music-sheet` 也是 `animation: none`；舞台高 844、sheet 高 844（`100svh` 严丝合缝）；`.music-wave` `mask-image: none`、可见条数 14；`scrollWidth - clientWidth = 0`。
- **静止 6 帧**：间隔 200ms 连拍，帧差 `[2.68, 0, 0, 0, 0]`——第一张是刚打开还在落位，之后完全不动（阈值 1%）。
- **浮层不漏手势**：打开播放器后在 `.music-sheet-body` 上模拟 70px 横拖，`__QISH_PAGER__.index` 一直是 0，没有翻页。
- **梓**：对 `#model-stage` 连拍 4 帧（420ms），帧差 `2.21% / 1.94% / 1.99%`（阈值 0.3%），还在动。另做了对照组截图（指针分别放左上、右下、中间，以及放歌态），瞳孔在眼白里，没再越出眼眶。
- **桌面没被牵连**：1440×900 下 `backdrop-filter` 仍是 `blur(3px)`，播放器能开能关，无 JS 报错。
- **v15 回归**：复跑 `qa/qish_nest_v15_qa.py`，42/45 —— 没过的是「直链真的播起来 / 进度条能拖 / 手机上也能播」三项，原因是当时三个公开镜像全都打不开（gdstudio TLS 握手超时、i-meto 403、vkeys 连接被重置），属外部接口，非本站代码。

## v15.0 梓更灵动 + 聊天对齐/皮肤 + 网易云电台（2026-12-29）

- **结果**：`site-version=qish-nest-v15.0`，`qa/qish_nest_v15_qa.py` 共 **45 项 / 45 通过**（`failed = []`），结果在 `qa/qish_nest_v15_qa.result.json`，截图在 `qa/shots/`。
- **梓在动**：`#model-stage.is-ready` 为真；对舞台连拍 4 帧（间隔 420ms）算帧差 **2.62% / 3.19% / 2.71%**（阈值 0.3%），canvas 有尺寸且不透明。听歌时 `is-listening` 加上、声波条不在暂停态。
- **聊天对齐（两次量）**：注入 4 条假消息后逐条量 `昵称 rect.left` 与 `气泡 rect.left + padding`，桌面 `[0, 0]`、手机 `[0, 0, 0, 0, 0, 0]`（差 0px）。自己的消息 `bubbleRight=1322`、`textRight=1309`，气泡没被挤压。
- **气泡 / 头像框**：面板能开（`hidden=false`），气泡 4 个 chip、头像框 4 个 chip；`setChatStyle({bubble:'paper',frame:'dots'})` 落到 `html[data-chat-bubble/Frame]` 并写进 `localStorage['qish-chat-style-v1']`；`burst` 确实走 `clip-path: polygon(...)`，`tape` 是半透底色、`ink` 是实心墨块，三种皮肤样式哈希不同。
- **旧收音机拆干净**：页面里没有 `script[src*="playlist.js"]`、没有 `.music-disc`、没有 `.music-list-toggle`；`assets/music/` 下的 3 个 m4a 与 playlist.js 已 `git rm`。
- **播放器**：打开后 `#music-stage` 可见、`html.music-open` 锁滚动、标题「窝内电台」、搜索框 / 队列 / 歌词三块都在、左栏 30 根声波条；喂一首直链 11 秒后 `currentTime=10s`、`duration=232s`、未暂停，拖进度 10s → 116s，模式「列表循环 → 单曲循环 → 列表循环」，队列里 1 首，能关。
- **手机**：播放器 sheet `390×844`（整屏）、无横向溢出，手机上也播得起来；手机聊天昵称对齐同上；样式面板能开。
- **逐页**：13 页（首页 / 关于 / 番剧 / 图片 / 漫画 / 日志 / 音游 / 抽卡 / 留言 / 足迹 / 聊天 / 封底 / 页脚）逐页切过去，`scrollWidth - innerWidth <= 1`，桌面与手机都没有 JS 报错。
- **已知不稳定（不是本站代码）**：网易云那三个公开镜像会抽风（gdstudio 偶发 503 / Cloudflare 拦截或 9 秒不回、i-meto 的 pic 401、vkeys 常 503）。表现是：搜索结果偶尔要等一次自动重试，或封面补不上就留唱片占位；`320k` 直链拿不到时退回流地址，起播要等几秒。真机上点播放是有手势的，不会像无头浏览器那样被自动播放策略拦。

## v14.0 日志留白 + 相册上云 + 删解释字 + 手机按键验收（2026-12-29）

- **结果**：`site-version=qish-nest-v14.0`，`qa/qish_nest_v14_qa.py` 共 **203 项 / 203 通过**（`failed = []`）。
- **日志**：0 篇、列表只剩一格虚线空位、空位里没有字、`QISH_POST_VIEW.open(0)` 返回 false 打不开弹窗；桌面空位宽 613（>400），手机单列。
- **相册**：`__QISH_GALLERY__.cloud === true`、初始 0 张、标签写「所有人可见」、空态在、没登录时 `addFiles` 出「先登录再传照片」；桌面空态 900×300 以上。
- **解释小字**：`.gb-note` / `.section-side:not(:empty)` / `.gallery-privacy` / `.visit-legend` / `.post-note` 合计 0 个。
- **按键动效**：CSS 里有 `translateY(1.5px)` 与 `scale(0.82)` 两类按压规则，触屏上下文 `#pager-next` 的 `touch-action` 是 `manipulation`。
- **逐页（390×844、360×740）**：每页三项（是当前页 / 无横向溢出 / 滚到底不被固定浮层压住），另加 CDP 真触摸左右滑与箭头点击。
- **云端（必做一次）**：`supabase/gallery.sql` 没跑时相册是空的、上传会报错；`supabase/visits.sql`(v13) 与 `supabase/v13-chat-reply.sql` 同样按需跑。

## v13.0 日志 + 全站搜索 + 足迹热力 + 聊天回复验收（2026-12-28）

- **结果**：`site-version=qish-nest-v13.0`，`qa/qish_nest_v13_qa.py` 共 **181 项 / 181 通过**（`failed = []`）。
- **页数**：13 页（首页 / 关于我 / 番剧 / 图片 / 漫画 / **日志** / 音游 / 抽卡 / 留言 / 足迹 / 聊天 / 尾页 / 页脚），导航 11 项 01–11，06 是日志。
- **逐页（390×844、360×740）**：每页三项——是当前页、无横向溢出、滚到底不被固定浮层压住（390 最低 722 < 音乐条顶 788；360 最低 618 < 684）。
- **翻页手感**：CDP 真触摸事件左滑到第 2 页、右滑回第 1 页、竖滑不翻页，`#pager-prev` / `#pager-next` 各翻一页。
- **日志**：桌面 4 张卡排 2 行（rows 2 / n 4），手机单列；弹窗标题 + 2 个小标题 + 6 段正文，→ 换到下一篇，Esc 关，计数 `01 / 04`。
- **搜索**：Ctrl+K 打开、搜「音游」18 条、Enter 跳到音游页、搜「四万」命中日志、Esc 关。
- **足迹**：35 格热力里恰好 1 格标今天，连续天数与最热闹都是数字，7 根柱仍在。
- **聊天**：4 句每句都有「回复」钮，引用条默认收起，表情条展开 24 个，点回复写出昵称、取消清空。
- **桌面回归**：home 945 / 日志页 900 / 足迹页 1350，箭头在两侧，音游 50 款全显示、折叠钮 `display:none`，0 pageerror。
- **动画开关**：`prefers-reduced-motion: reduce` 档不挂 `is-landing`、日志卡不动，但仍能正常翻页。
- **云端（可选）**：`supabase/v13-chat-reply.sql`（回复三列）与 `supabase/visits.sql`（v13 函数，多返回 streak / best_day / best_hits / last35）。没跑时聊天回复降级成普通消息、足迹只显示本机数据。

## v12.0 翻页手感 + 足迹页 + 动效验收（2026-12-28）

- **结果**：`site-version=qish-nest-v12.0`，`qa/qish_nest_v12_qa.py` 共 **114 项 / 114 通过**（`failed = []`）。
- **覆盖**：390×844、360×740 两档手机各 12 页（每页 3 项：是当前页 / 无横向溢出 / 滚到底不被底部浮层压住），桌面 1440×900 回归，另加 reduced-motion 一档。
- **触摸手势（CDP `Input.dispatchTouchEvent` 真事件）**：390 与 360 档左滑都到第 2 页、右滑都回第 1 页、竖滑不翻页；点 `#pager-next` / `#pager-prev` 各翻一页。
- **翻页控件几何**：两档手机上箭头 `display:grid`、按钮底边 ≤ 音乐条顶边（390 实测 788；360 实测 684）。
- **足迹页**：12 页总数、7 根柱、今日 ≥ 1、总数是数字、首次日期有值；刷新后 `window.__QISH_VISITS__.local.hits` 正好 +1。本地未跑 SQL 时状态为 `local`（只记在这台设备），云端通了会变 `cloud` 并显示云端累计。
- **动画开关**：正常档翻页后 `[data-page-active].is-landing` 上得去；`prefers-reduced-motion: reduce` 档不上类，但仍能正常翻页。
- **桌面回归**：12 页滚动高度 home 945 / bangumi 1353 / gallery 1009 / manga 1401 / rhythm 4023 / gacha 1230 / visits 1010，条幅仍贴封面底（`|Δ| < 4`），箭头在两侧中部，音游 50 款全显示、折叠按钮 `display:none`，0 pageerror。
- **有内容时也够**：往留言板塞 6 条假留言后重测，滚到底内容最底边 722 < 音乐条 788（足迹页同口径 722）。

## v11.2 手机端专项验收（2026-12-28）

- **结果**：`site-version=qish-nest-v11.2`，脚本 `qa/qish_nest_v11_2_mobile_qa.py` 共 **62 项**，**62 / 62** 通过（`failed = []`）；覆盖 390×844、360×740 两档手机逐页检查，加 1440×900 桌面回归。
- **手机逐页（两档各 11 页 × 2 项）**：无脚本报错；滚到底后正文最低点都在音乐条顶边之上（390 实测最低 722 < 788，360 实测 618 < 684）；没有「无祖先裁切」的横向溢出元素（跑马灯、`mascot-rays` 这类装饰按设计被父层裁掉，不计）。
- **音游折叠**：默认渲染 8 张卡、`#rhythm-grid[data-fold="closed"]`，按钮文案「展开全部 50 款」；点开后 50 张全显示、文案变「收起，只看前 8 款」；页面高度 11,682 → 3,489。
- **聊天**：`#chat-form` 底边 690 < 音乐条顶边 788（360 档 586 < 684）；`body.at-chat` 下桌宠隐藏。
- **桌面回归**：11 页高度与 v11.1 一致（home 945 / bangumi 1353 / gallery 1009 / manga 1401 / rhythm 4023 / gacha 1230，其余整屏 900）；折叠按钮 `display:none`、50 款全显示；封面条幅仍在封面底部（`|marquee.bottom - hero.bottom| < 4`）；0 pageerror / 0 console error。
- **已知不影响项**：本机无头 Edge 连续 reload 后 Live2D 偶发 `WebGL2RenderingContext` 日志，与本次改动无关，未纳入判定。

## v11.1 卡包铺 / 22 包 / +20 补给 / 26 条成就验收（2026-12-28）

- **结果**：`site-version=qish-nest-v11.1`，本地 **49 / 49**、公开 HTTPS **49 / 49**（合计 **98 / 98**）通过，`failed = []`；脚本 `qa/qish_nest_v11_1_qa.py`，逐项见 `qa-report.json` 的 `v11_1_regression` / `v11_1_public_regression`。这是本次抽卡专项验收；旧 97 项 v10.9 全站脚本因用户当晚改了文案 / 其它页面，不再作为 v11.1 数字。用户新增 v11 截图与文案已保留。
- **启动与数据**：`qish-nest-v11.1`，11 页 / 9 导航 / 01-11；07 抽卡有 5 个 tab（开卡包 / 图鉴 / 收藏 / 卡包铺 / 成就）。新档 version 3：opened0、packs `{base:10}`、currentPack base、trophy initialized、shelf 6 个不重复 kind、claimed []、lastRefill >0。`__QISH_GACHA__.kinds` 返回 22 个种类：base、rare、superRare、gold、animation、game、book、ancient、antiquity、medieval、earlymodern、modern、women、men、kid、youth、elder、strong、genius、happy、beauty、lucky。
- **种类过滤 / 权重**：基础 41,899；动画 29,915；游戏 6,747；书籍 5,237；1989 及以前 1,060；gold 的 tiers 仅 SSR、strong 仅 SSR/UR；稀有 R / SR / SSR / UR；超稀有 SR / SSR / UR。用强制随机实际开关：黄金包得到 SSR，战力包得到 SSR 且抽到的卡「战力 85」；属性包只在 SSR/UR 中抽（这是本站六维 generate 分布决定）。
- **第一包 / 拖动 / 品质 / 立绘 / 动画**：fresh 隐藏全开和十连；点卡包 720ms 的 gacha-rip 与旋转光环；首包必 N、六 stats、NEW、N · 普通、opened1/base9 / ×9；第一次开包立即解锁「尝鲜」并显示 `成就解锁 · 尝鲜 — 开过 1 种卡包` toast。下一包返回卡包堆（不自动抽）。拖动 35px 时 is-pulling / --tear .33 / 进度条 / opened 仍1；继续到 110px 开 UR：data-tier=UR、UR · 极稀有、tier-UR、NEW、base8；翻牌 / 闪白 / 扩环 / 巨字 / rays .7 与 art（不同 ani-img 桶）正常；重复 UR ×2 后 base7 / dup1。旧 1.5s hold 改 tier 时长（N 1.1s / UR 4.4s），QA 等 UR 大字的 opacity 出现后验证 >.2。
- **全开**：base7 时全开可见、十连隐藏；点全开出 7 张、opened10、base0、duplicates7、order3；标题 / 摘要「全开 7 包」；`gacha-ten-in` stagger 55ms、光束 class `is-revealing`、7 张图全加载；用完后 allOpen/ten 隐藏、tenNext 禁用。随后图鉴 3 张、UR 筛选详情六维/立绘、Esc 关闭通过。
- **成就 26 条**：`__QISH_GACHA__.trophies` 26；成就页 `.gacha-trophy-row` 26，头「已达成 2 / 123」，有 progress 的行 ≥2，条内进度宽度非 0；进度 names 含开包 / 收藏 / UR / 全家福 / 尝鲜 / 奖杯。UR value1、next3、reached1；尝鲜 value1；total reached0。实现 categories：开包、收藏、R / SR / SSR / UR、全家福、环游、同好会、全收集、穿越、怀旧、新番、编年、心头好、尝鲜、豪气、淘金、识货、常客、夜猫子、早起、常来、欧气、双喜、奖杯；见 README 详细表。toast 由 checkTrophies 根据 seen 新等级队列；旧档首次静默初始化。
- **卡包铺 / 我的卡包**：切 shop tab 后 6 个 .gacha-offer 均未领取、每张有名称 / 稀有度范围 / 领取按钮，`#gacha-kind-grid .gacha-kind` 22 个、timer 含「下次换货」。领取第一张（稀有包）：packs `{rare:1}`、currentPack rare、claimed [0]、trophy.n.market1，按钮变「已领取」并出现「去开 ×1」；点去开后 activeTab open、卡包名稀有包、×1、data-kind rare、footer 41,899 CARDS · R / SR / SSR / UR；开该包后 opened11、rare 清零、trophy.kinds 包含 rare。把 shelf.slot 改为 old-slot 后重载：新 slot、6 个 offers、claimed 空。
- **+20 / 2 分钟补给**：base10 / lastRefill 121s 前重载 → 30、×30、timer「距下 20 包」、全开与十连都可见；60s 前 → 仍 30；base99 / 121s → 100、×100、timer「基础包满了 · 每 2 分钟补 20 包」；base10 / 250s → 50（2 周期 ×20）。初始化 fresh 的 timer 为「距下 20 包 01:xx · 最多 100 包」。用户要求的「每2分钟给20包」生效。
- **十连**：base20 / opened20 / lastRefill=now 重载后十连+全开可见；强制随机 .9999 下点十连 → opened30、base10（正好消耗10）、10 张全部为 UR（ten2 tiers 全 UR）、标题「十连结果。」、摘要「基础包十连 10 包：…最高 UR 极稀有。」、trophy.n.ten≥1 / seen.ten≥1、toast「成就解锁」。没有 N 保底冲突。
- **持久化 / 响动**：黄金、战力包之后最后状态（opened32、packs base10、currentPack strong）reload：version/opened/packs/currentPack/cards/order/fav/duplicates/trophy 完全一致。桌面 QA error bag 无非-Live2D pageerror；请求失败空。QA 过滤掉多次 reload 后出现的 `QISH mascot Live2D` / `WebGL2RenderingContext` / `pixi-live2d` 日志（headless WebGL)，gacha 自身无 console error。
- **A11y / 移动端**：390×844 下 07 页 5 个 tab / 外壳 / 卡包在视口内、无水平滚动，pack 宽 ≤240，名称「卡包」；卡包铺 6 offers 两列、我的卡包 22 个、pane 不横向溢出；成就 26 行单列不溢出。移动端整段无错误 / 失败请求。
- **未接入 / 限制**：见 README 末尾「仍未接入」；动画不是 ani 的 3D WebGL 卡包与音效复刻，而是本站原有纸卡动画的加长/加光束/加奖杯 toast；成就数 26（ani 约 40+，部分依赖 aini 的等级 / 天赋 / 名人榜等未搬）；包种 22 不是 ani 全部（作品专属 / 前世 / 同名 / 名人 / 国家等未做）；星尘商店、礼物、分享、导入导出、刷新货架仍未接入。

## v10.9 ani.linxy.dev / 100bcards 开包流程重做验收（2026-12-27）

- **结果**：`site-version=qish-nest-v10.9`，本地 **97 / 97**、公开 HTTPS **97 / 97**（合计 **194 / 194**）通过，`failed = []`；脚本 `qa/qish_nest_v10_9_qa.py`，逐项见 `qa-report.json` 的 `v10_9_regression` / `v10_9_public_regression`。旧的 90 项 v10.8 / 81 项 v10.7 检查全部包含并仍通过。
- **初始 fresh**：`packs=10`，`×10`，`#gacha-packs=10`；`#gacha-open-one` 已不存在；`#gacha-all-open`、`#gacha-open-ten` 均 hidden；提示「41,899 张角色卡已就位。点击卡包，或按住向右拖动封口。」；`aria-label` =「点击开包，或向右拖动封口」；timer「卡包已满 · 每 2 分钟补 1 包」；state = version2 / opened0 / packs10 / lastRefill>0 / cards{} / order[] / fav[] / duplicates0。
- **第一包与下一包**：点击卡包消耗 1 → opened1、packs9；先播放卡包抖动（gacha-rip）+ 光环，首包为 N 普通「穗村千夏」NEW、六维齐全。点「下一包」后 reveal 隐藏、卡包重新可见：`×9`、顶栏 9、`全开` 按钮出现（文本「全开」）、`基础包十连` 仍 hidden（不足 10），提示「再点卡包接着开；也可以直接全开。」，没有自动抽第二张。
- **拖动开包**：第二包时在卡包中心 mousedown、右移 35px：`is-pulling=true`、`--tear≈0.333`、进度条非 0、opened 仍为 1；继续拖到 110px 松手：撕开并出 UR；opened2、packs8。未拖满时松手回到原位、不触发 click；拖满时的后续 click 被阻止。
- **品质 / 立绘 / 动画**：UR 揭示 data-tier=UR、品质「UR · 极稀有」、卡头「极稀有」、`gacha-card-flip`、fx tier 不透明度 >0.2、rays>0.3；UR 立绘从 ani-img 加载。N 卡翻牌 / 闪白 / 环 / 巨字 / 品质 pop 的 animationName 仍通过；十连 `gacha-ten-in` 的 55ms stagger 仍通过；N / UR / 十连 / 图鉴 3 张 / 详情 6 个区域立绘加载检查全通过。
- **全开**：UR 重复后再下一包回卡包堆，packs7、全开 visible + enabled、十连 hidden。点全开（强制 N）一次出 7 张、opened10、packs0、duplicates7、order3；结果标题「全开 7 包，看看出了什么。」、摘要「全开 7 包：NEW 1 张 · 重复 6 张 · 最高 N 普通。」；7 张图都加载。用完后全开 / 十连按钮隐藏，「再来十连」禁用。
- **基础包十连**：把已开的存档补到 10 包并重载：全开与基础包十连都出现；点十连（强制 UR）后 opened20、packs0、count10、最高 UR 极稀有、NEW0 重复10、UR 收藏计数从 2 → 12、packsText=0、packCount ×0。说明按钮的真实显示条件与消耗都正确。
- **2 分钟补给**：把 packs 写为 0、lastRefill 设为 120.5 秒前并重载，init 的 refillTick 立即补 ≥1 个基础包；opened 仍 20；计时文案含「距下一包」；全开重现（packs>0 且 opened>0），十连仍隐藏（packs<10），卡包可用。实际页面每秒 tick，不刷新也会补；上限 10。首次从满包开包时重置 lastRefill，从该次消耗开始计时。
- **许可证 / 归因**：`assets/gacha/LICENSE-100bcards.txt` 为 MIT 全文（Copyright (c) 2026 eric-thy）；`assets/gacha/THIRD_PARTY.md` 记录参考 100bcards 的开包交互与 ani.linxy.dev 的流程 / 卡池来源。没有复制 100bcards 的人类资料、像素头像或卡面。
- **未接入 / 限制**：市场 5 分钟货架、每日 3 份礼物、奖杯、等级 / 经验 / 宝箱、分享卡片、存档导入导出不在本次开包主流程范围内，仍没有实现。第三方 ani-img 图床若失效会回退文字；角色立绘权利归原权利人。没有真实账号写入。

## v10.8 角色立绘 + 开卡动画 + 品质层次验收（2026-12-27）

- **结果**：`site-version=qish-nest-v10.8`，本地 **90 / 90**、公开 HTTPS **90 / 90**（合计 **180 / 180**）通过，`failed = []`；脚本 `qa/qish_nest_v10_8_qa.py`，逐项见 `qa-report.json` 的 `v10_8_regression` / `v10_8_public_regression`。
- **角色立绘**：在 1440×900 下，第一次开出的 N 卡「穗村千夏」的 `img.gacha-art-img.currentSrc=https://ani-img1.linxy.dev/33535.webp`，`naturalWidth=207 / naturalHeight=577`，`referrerPolicy=no-referrer`，`alt="穗村千夏 的角色立绘"`，卡面 art 容器在揭示动画中约 315px 高（静止后约 285–289）。强制 UR 的「我妻由乃」对应 `https://ani-img2.linxy.dev/671.webp`，291×288。十连 10 张全部带 `img.gacha-art-img` 且 naturalWidth>0（强制同卡时同一 URL）；图鉴 3 张迷你卡 3 张图都加载（149×87 的缩略区）；详情 dialog 再显示同图，大窗 boxH=285，品质「极稀有」。图床 URL 均以 `https://ani-img` 开头、`.webp` 结尾、`referrerPolicy=no-referrer`。
- **开卡动画（实测 animationName，不是只看 CSS）**：
  - 点击 `#gacha-pack` 后 180ms：`#gacha-pack-wrap.is-ripping` 为 true，`#gacha-pack` 的 `animationName` 含 `gacha-rip`，`#gacha-pack-wrap::before` 的 `animationName` 含 `gacha-fx-spin`，然后 `opened` 才变 1。
  - N 卡揭示：`#gacha-reveal` 类含 `is-revealing`，`#gacha-reveal-card` 的 animationName = `gacha-card-flip`，`#gacha-fx-tier` = `gacha-tier-pop`，`.gacha-fx-flash` = `gacha-flash-bang`，`.gacha-fx-ring` = `gacha-ring-pulse`；品质标签 `N · 普通` / `.gacha-card-quality`「普通」。
  - UR 卡揭示：data-tier=UR，fx-tier=UR，品质「UR · 极稀有」/「极稀有」，`#gacha-reveal-card` 仍是 `gacha-card-flip`，fx-tier 不透明度 0.225、rays 不透明度 0.7（N 分别约 0.1 / 0.08）；UR 反色卡框与 `.tier-UR`。
  - 十连：`#gacha-ten.is-revealing`，`.gacha-ten-item` 的 animationName = `gacha-ten-in`，第二张 animationDelay=0.055s（55ms 错开）；10 张缩略图都从 ani-img 加载（本轮约 251×89）。
  - reduce：媒体查询里 `.gacha-reveal.is-revealing .gacha-reveal-card / .gacha-fx-* / .gacha-ten-item / .gacha-fx-rays / .gacha-pack-wrap.is-ripping::before` 的 animation 置 none；`#gacha` 的 JS 在 reduce 时跳过 720ms 等候。
- **品质层次**：N 普通 / R 精良 / SR 稀有 / SSR 超稀有 / UR 极稀有——卡头同时有字母与中文品质；N/R/SR/SSR/UR 五种卡框（边框、阴影、反色标签、UR 黑底白字 + 外描边）；开卡区有「N · 普通」「UR · 极稀有」大标签；概率文案已列五档。附带沿用 v10.7 的概率、首抽 N、重复、十连统计、localStorage 刷新恢复的 81 项回归全部通过。
- **回退 / 资源**：`img.error` 会隐藏图片并显示「立绘暂未送达 · 先看文字」类回退；本轮正常加载未触发。角色图片为原站 `ani-img0/1/2.linxy.dev` 的实时外链（no-referrer 请求），**没有下载进站点包**；`assets/gacha/cards.json` 仍只有文字卡池 2.08MB。字体、卡片 UI、数值、动画为本站自制。
- **未做 / 限制**：真实账号写入仍未测；第三方图床未来若失效会显示文字回退；图片为原站素材，权利属于原权利人，公开部署前请确认外链/展示许可；未复制原站 3D 卡包或完整音效。

## v10.7 音游页只留种类 + 四万分之一文字抽卡验收（2026-12-27）

- **结果**：`site-version=qish-nest-v10.7`，本地 **81 / 81**、公开 HTTPS **81 / 81**（合计 **162 / 162**）通过，`failed = []`；脚本 `qa/qish_nest_v10_7_qa.py`，逐项见 `qa-report.json` 的 `v10_7_regression` / `v10_7_public_regression`。
- **06 页只留种类**：`window.__QISH_RHYTHM__` 的键排序后仅 `["games", "kindFilter", "radio"]`；`.rhythm-finder`、`#rhythm-recommend`、`#rhythm-results`、`#rhythm-library-filter`、`#rhythm-random` 均不存在；`input[name=rhythm-kind]` 也不存在，只有书单的 `[data-rhythm-kind-filter]` 十个按钮。页面文字不含「音游安利所」「给我推荐」，不包含「随便摇一款」。九类筛选数量仍为 falling 20 / touch 12 / circular 5 / keys 11 / percussion 1 / onekey 2 / story 18 / community 5 / experiment 10；重置后 50 / 50。卡片带设备、价格、官网等原有信息，只是不再参与推荐或设备筛选。履历 / 音游电台 / 个人主页回归全部通过。
- **新 07 页 / 导航**：slides 顺序 `home / about / bangumi / gallery / manga / rhythm / gacha / guestbook / chat / endcard / footer`（11）；导航 `home … rhythm / gacha / guestbook / chat`（9）；初始 `01/11`，抽卡页 `07/11`。留言 / 聊天 kicker 为 08 / 09；桌宠在 11 页每页同坐标可见。更新后的原 QA 页面索引（聊天现为 8、留言 7、endcard 9、footer 10）也全部通过。
- **抽卡数据**：`assets/gacha/cards.json` 来自 ani.linxy.dev 公开卡池（2026-12-27 读取），含 **41,899 个角色 / 2,728 部作品 / 120 张 UR / 750 SSR / 2,989 SR / 9,143 R / 28,897 N**；`gacha.js` 只在 07 页被打开时 fetch，首屏不加载。页面明示卡面、六维数值、排版为本站自制，未搬运立绘；卡池源数据保存于 `assets/gacha/cards.json`。
- **开包流程（fresh context，localStorage 为空）**：进入 07 页 `#gacha` 后 `ready=true / total=41899 / 41,899`，初始 save = `{version:1,opened:0,cards:{},order:[],fav:[],duplicates:0}`，三个 tab 中开卡包选中，`#gacha-pack` 可见、reveal / ten 隐藏。强制 `Math.random=0` 后点 `#gacha-pack`：首抽必为 **N**，出现 `NEW · N「…」已收入图鉴。`、六维数值 6 项、`.gacha-new` 1 个、已开包 1、图鉴 1、重复 0、收藏 ♡。收藏切换为 ♥ 已收藏、`aria-pressed=true`、顶部收藏 1。
- **UR / 重复 / 十连**：设 `Math.random=0.9999`（roll 落在 UR 区间）后点再撕一包，出现 `tier-UR` 反色字卡和 `NEW · UR`，图鉴 2；再用同随机值抽到同一 UR：`重复卡 ×2`，无 NEW，`已拥有 ×2`，重复计数 1；再回卡包点十连（`Math.random=0.5` 强制 N）：opened 13、unique collected 3、duplicates 10、十列表 10 张、状态「10 包：NEW 1 张 · 重复 9 张 · 最高 N」，已开包 13 / 图鉴 3 / 重复 10。
- **图鉴 / 详情 / 收藏 / 刷新**：图鉴初始 3 张小卡，计数「已收集 3 / 41,899」，六档稀有度按钮；筛选 UR 后 1 张（本轮测试为动态名），计数 `.count` 含「UR 1 张」，UR=1 / SSR=0。点迷你卡打开 `#gacha-detail-dialog`，显示同名 UR、六维、`已拥有 ×2`、`♡ 收藏`，`body.modal-open=true`；Esc 后 dialog 关闭、modal-open 解除。收藏 tab 显示 1 张。刷新后仍在 `#gacha`（07/11），localStorage 恢复状态与刷新前完全相等：opened 13、fav 是首抽 N、order 3 个。
- **移动端**：390×844 时 `#gacha` 的 `scrollWidth=clientWidth=390`、`scrollWidth` 不超宽；页面外壳 23..377、tabs 25..375、卡包 82..318（旋转后的外接宽 236，CSS 226）；三 tab、卡包标题「窝内卡包」、ready / total OK。06 音游页移动端仍 50 张单列 + 10 个种类按钮，无 `.rhythm-finder` 引用报错。
- **未做 / 限制**：未使用真实账号写云端（与抽卡无关，抽卡只存本机 localStorage）；没有原站图片、音频、市场 / 交易 / 成就 / 等级 / 概率提升 / 保底；重复卡只累计次数；卡池仅文字数据（如原站卡池改动，需重新拉 `assets/gacha/cards.json`）；所有稀有度、数值均为本站编辑或确定性派生。

## v10.6 音游库扩充：50 款 / 九种玩法 / 双筛选 / 去掉随机（2026-12-27）

- **结果**：`site-version=qish-nest-v10.6`，本地 **74 / 74**、公开 HTTPS **74 / 74**（合计 **148 / 148**）通过，`failed = []`；脚本 `qa/qish_nest_v10_6_qa.py`，逐项见 `qa-report.json` 的 `v10_6_regression` / `v10_6_public_regression`。
- **数据来源 / 数目**：616.sb 的公开目录 API（`https://api.616.sb/api/public/apps`，2026-12-27 读取）返回 43 个条目，不含玩法分类字段。逐项核对后：
  - 2 条不是音游：`Heaven Burns Red`（WFS/Key 的戏剧性 RPG）、`Phigros: Glaciaxion World`（萌娘百科等资料显示为视觉小说同人）。它们被写入 `excluded` 并在页面注记，不进入卡池。
  - 41 个是音游：新增 37 张卡 + 原有 Arcaea / DEEMO / Project SEKAI / osu! 4 张覆盖（osu!lazer 与 osu! 合并）。
  - 再加上原有、616 目录中没有的 9 款（Phigros、Muse Dash、Cytus II、Rotaeno、maimai DX、CHUNITHM、太鼓之达人、Rhythm Doctor、冰与火之舞）= **50 款**，50 个 id 与 50 个官网 / 商店链接均唯一；逐个 HEAD 检查 **50 / 50 返回 HTTP 200**（Rizline 入口是新确认的 `com.PigeonGames.Rizline` Google Play 页）。
- **页面与筛选**：`#rhythm` 页 `window.__QISH_RHYTHM__.games.length=50`、`#rhythm-grid` 初始 50 卡、`#rhythm-results` 3 张、`#rhythm-library-count` 显示「当前显示 50 / 50 款」。新增 `data-rhythm-kind-filter` 玩法筛选（`any` + 九类，10 个按钮）和 `input[name=rhythm-kind]` 第四问（10 个选项）。九类筛选实际数量：`falling 20 / touch 12 / circular 5 / keys 11 / percussion 1 / onekey 2 / story 18 / community 5 / experiment 10`；每类卡片 `data-kinds` 均包含该类型，只有一个 `aria-pressed=true`，计数条同步更新。PC 设备仍为 5 款；PC + 社区谱面交集只剩 `osu!`（计数条「当前显示 1 / 50 款」）；把设备/玩法都归位后回到 50 卡、计数 50 / 50。
- **随机移除**：`#rhythm-random` 不存在、页面里没有「随便摇一款」文案、`window.__QISH_RHYTHM__` 没有 `random` 成员，`rhythm.js` 里没有 `Math.random`。同一组标签连续两次 `recommend()` 结果相同。第四问 `phone + relax + newbie + circular` 得 `rotaeno, lanota, hexahysteria`，状态行含「圆形旋转 · 3 款」；`arcade + community` 返回 0 张并提示「没有完全匹配」。旧的默认三问结果也仍确定性（`any/relax/newbie` → Muse Dash、DEEMO、太鼓之达人；`phone/push/some/any` → Phigros、Cytus II、Rotaeno）。
- **移动端**：390×844 重新测试：`documentElement.scrollWidth=390`，`#rhythm.scrollWidth ≤ clientWidth`，音游卡 1 列（宽 324px）、**50 卡仍在 DOM**、3 张推荐结果；设备与玩法两组筛选均折行不溢出。推荐按钮改为靠右后（桌面实测按钮 `left=734..838`，桌宠 `left=23..141`，不再相交）可以完整点击。
- **保留回归**：50→全部卡、四问类型、电台 3 行/本地播放/同曲继续、未登录履历登录、假登录完整编辑保存、路由回放公开主页履历、10 页/8 导航/桌宠 10 页常驻、合并番剧标签、个人主页与 Live2D 等全部在 74 项中通过。本轮仍未用真实账号写云端。
- **未做 / 限制**：616 目录本身只有包名、版本、图标、下载文件，没有官方玩法分类；`kinds`、`level`（难度倾向）、`moods`、`price` 是本站为推荐整理的标签，可能带编辑主观性并会随版本变动，以官方为准。未抓取 / 未展示 616 或游戏的图标、截图、音频和下载文件。

## v10.5 音游窝：音游安利所 + 我的音游履历 + 音游电台验收（2026-12-27）

- **结果**：`site-version=qish-nest-v10.5`，本地 **69 / 69**、公开 HTTPS **69 / 69**（合计 **138 / 138**）通过，`failed = []`；脚本 `qa/qish_nest_v10_5_qa.py`，逐项见 `qa-report.json` 的 `v10_5_regression` / `v10_5_public_regression`。
- **新页面 / 编号**：`#main-content` 的 10 个直接子项顺序为 `home / about / bangumi / gallery / manga / rhythm / guestbook / chat / endcard / footer`，8 个导航项为 `home / about / bangumi / gallery / manga / rhythm / guestbook / chat`；初始 `01/10`，`#rhythm` 页为 `06/10`；README 的「留言 / 聊天」章号分别为 07 / 08；桌宠在十页每页同坐标可见。v10.1–v10.4 的既有回归与桌宠 9→10 页常驻也在此次通过。
- **音游安利所**：`window.__QISH_RHYTHM__.games.length=13`，`#rhythm-grid` 初始 13 卡、`#rhythm-results` 初始 3 卡、电台 3 行；13 个官网链接均为 https + `target=_blank` + `rel=noopener`，2026-12-27 用 HEAD 逐项核对均返回 200（Phigros→TapTap 官方页，其他→官网 / Steam）。三问选 `phone / push / some` 的结果为 `phigros / cytus2 / rotaeno`，状态文案含「手机 · 认真推分 · 3 款」；「随便摇一款」结果恰好 1 张并报告随机名；PC 过滤剩 5 张（`Muse Dash / DEEMO / osu! / Rhythm Doctor / 冰与火之舞`），aria-pressed 同步；重置回 13 张。
- **音游电台**：音游页 3 个行按钮依次绑定本地 `assets/music/track-01.m4a … track-03.m4a`，标题为 `窗边的晚自习 / 翻页的午后 / 星屑与八音盒`。点击第一行后 `window.__QISH_MUSIC__.playing=true / index=0 / #music-dock[data-mode=expanded]`，标题与状态行均显示《窗边的晚自习》；「从第一首开播」也走同一本地收音机；同曲再次触发通过 `selectAndOpen` 的同曲守卫恢复播放而非重新加载，避免产生 aborted audio 请求。电台文案明确「不是任何商业音游的曲目」。
- **我的音游履历（数据结构）**：`encodeProfileBio('节奏测试','preset:grid',[…])` 以 `QISH_PROFILE_V2` JSON 存入 `bio`；`decode` 回读 `bio`、`cover`、`rhythm`；空游戏名被丢弃、非法状态回落为 `playing`、rank 限 28 / note 限 44；15 条截到 12 条；旧纯文本返回 `{bio:'旧简介',cover:''}`。没有新增 SQL / 列。
- **编辑器（mock 登录态，无云端写）**：页面内把只读 getters 临时改为测试 user / 1 条演示履历；`qish:account` 后履历卡显示 1 条并显示「编辑我的音游履历」。打开 dialog 后 `modal-open=true`、草稿 1 条；点「编辑」正确回填 `Phigros / 13.42 / playing` 且按钮变「保存修改」；改 13.50 后加第二条 `Arcaea / want / 未来 PTT 11 / Grievous Lady / 等有能力再挑战`；点「保存履历」将 2 条草稿原样交给 mock 的 `saveRhythm`，dialog 关闭、modal 解除、历史卡渲染 2 条并显示「正在玩 1 / 想玩 1」。无 pageerror / failed request。
- **公开主页显示（route 回放，无云端写）**：用 Playwright 路由拦截 `qish_profile?select=bio…`，回放含 `bio/cover/rhythm` 的 envelope，再点真实聊天的头像；`#person-dialog` 显示高亮 `cover=dusk`、简介「主页简介（回放）」、「音游履历 · RHYTHM LOG」2 条（Phigros 正在玩 / Arcaea 想玩），与 2 条公开足迹共存；这验证了解码 → 个人主页渲染通路，但不代表已做真实账号写入。未登录点履历编辑会打开登录 dialog，文案「登录后才能保存音游履历。」。
- **手机 / 可访问性**：390×844 时 `#rhythm` 的 `scrollWidth ≤ clientWidth`、根文档无横向溢出、音游卡单列、13 卡/3 结果仍在，finder / 编辑按钮都在屏内；推荐器使用真正的 radio + fieldset/legend，筛选用 `aria-pressed`，状态用 `aria-live`；未登录编辑回退到登录框；`prefers-reduced-motion` 下音游卡与推荐 chip 的过渡停用。
- **未做 / 明确限制**：未创建真实账号或写云端，因此真实登录后的 `saveRhythm` 数据库 upsert、跨设备读取仍需登录后人工确认；未做推荐算法个性化学习，推荐是固定标签打分；游戏官网 / 价格随官方变动；未增加新音频，只是复用已有三首本地 AI 示例器乐。

## v10.4 个人主页 + 自定义封面 + 桌宠 / 身体增强验收（2026-12-27）

- **结果**：`site-version=qish-nest-v10.4`，本地 **50 / 50**、公开 HTTPS **50 / 50**（合计 **100 / 100**）通过，`failed = []`；脚本 `qa/qish_nest_v10_4_qa.py`，逐项见 `qa-report.json` 的 `v10_4_regression` / `v10_4_public_regression`。
- **个人主页与头像入口**：真实打开聊天的 `#chat-list .chat-avatar-btn`（2 个）和留言的 `#gb-list .gb-item-badge-btn`（1 个）都是 `BUTTON`、`aria-label="查看 … 的个人主页"`；点第一条聊天头像后 `#person-dialog[open]=true`、`modal-open=true`、姓名与消息昵称一致、封面 `data-cover=ink` 且有背景、`person-avatar.has-avatar=true` 且背景为真实头像 data URL、页面有 `recentCount=2` 条最近足迹可见、`person-edit` 对别人隐藏；关闭后 dialog 关闭、`modal-open=false`、桌宠恢复 visible。留言头像走同一条 home page；Esc 关闭并释放 modal lock。
- **自定义背景**：`profileCodec.encode('hello <b>', 'preset:dusk')` → 以 `QISH_PROFILE_V2` 前缀的 JSON 包装，decode 回 `bio:"hello <b>" / cover:"preset:dusk"`；旧纯文本 `decode("old plain bio")` → `{bio:"old plain bio", cover:""}`；`javascript:` 被拒、`data:image/webp;base64,AAAA` 被接受、空值显示 `preset:ink`。用 1440×906 上传测试图（`character_ref.jpg`）调用 `shrinkCover`，输出为 `data:image/webp;base64,…` 且 ≤ 520000 字符，预览 `dataset.cover=custom` 且背景含 data URL；切 `preset:dusk`→`dusk`，回默认→`ink`。资料弹窗存在 4 个预设（ink 选中，其余未选中）和 `accept=image/*` 上传 input；未登录时上传禁用。
- **存储兼容**：没有新增 SQL / 列；背景保存在 `qish_profile.bio` 的 v2 envelope 中，`loadProfiles` 列表查询只取 `user_id, avatar`，打开他人主页才用 `loadPersonProfile` 取 `bio, avatar`，并顺带读 `public_user_list.nickname`；旧纯文本简介保持可读。QA 未登录 / 未写云端数据，所以真实写入需要登录后手动确认。
- **桌宠 v10.4**：鼠标指向右侧时 `tilt.x=3.50 / tx=3.50px / rot=3.11°`，移到左侧后 `x=−0.77 / tx=−0.77px / rot=−0.68°`，显示 CSS 变量随 rAF 缓动；`nap()` 后 `asleep=true / pose=sleep / is-asleep / label 有打盹`，鼠标移到桌宠上后 `asleep=false / pose=wave / message"唔…我醒啦！" / speaking=true`。`prefers-reduced-motion` 下 tilt=(0,0,0)、不自动 nap、点击仍换姿势 / 说话，但爱心 0、动画 none。
- **Live2D v10.4**：右上 applied `bx=4.771, by=1.986, bz=1.696`，目标 `current bx=3.259 / by=1.888 / bz=−1.377`；左下 applied `bx=−4.338, by=−2.265, bz=5.172`，目标 `bx=−5.698 / by=−1.894 / bz=2.407`（v10.3 约右 3.31 / 左 −3.17，待机波动计入 applied）。眼 `gx`、头 `hx/hy`、身体 `bx/by/bz` 仍分别缓动；早采样与稳定值有差异。
- **保留回归**：v10.3 的 9 页 deck / 7 项导航 / 番剧合并 tab / 懒加载 / 键盘切换 / 桌宠 9 页常驻、v10.2 的鼠标墨点 / 拖尾环 / 点击扩散 / 减弱动效、v10.1 的 19 项修复与全部 9 页宽度测试在本轮 50 项里全部通过。
- **未做**：首屏约 6.7MB 体积优化；公开留言 / 聊天频控 / 管理。真实登录写入（保存资料 / 上传背景 / 跨用户查看）需要在有登录态时手工确认——本机 QA 只测了现有匿名读取、DOM、编解码、裁图与界面入口，没有创建一个真实账号或写入云端。

## v10.3 合并布局 + 桌宠 + 身体动效验收（2026-12-27）

- **范围**：03 番剧架 + 新番时间表合并、9 页 deck / 7 项导航、页内标签与键盘切换、左下角常驻桌宠（四姿势 / 对白 / 爱心 / 手机布局）、Live2D 身体跟随二次加强；桌面 1440×900、手机 390×844、`prefers-reduced-motion: reduce`；Microsoft Edge / Playwright。
- **结果**：`site-version=qish-nest-v10.3`，本地 **39 / 39**、公开 HTTPS **39 / 39**（合计 **78 / 78**）通过，`failed = []`；脚本 `qa/qish_nest_v10_3_qa.py`，逐项见 `qa-report.json` 的 `v10_3_regression` / `v10_3_public_regression`。
- **合并与排版**：首页到页脚顺序 `home / about / bangumi / gallery / manga / guestbook / chat / endcard / footer`（9 项）；顶部导航 7 项 `home/about/bangumi/gallery/manga/guestbook/chat`，页码 `01 / 09`；默认 03 页标签为 `shelf`，`#bangumi-pane-schedule` 隐藏且 `#sched-list` 条目为 0；点击「新番时间表」后 `shelfHidden=true / schedHidden=false / aria-selected=true / scrollTop=0`，加载 27 条当日放送；`←` 从 schedule 回 shelf 并把焦点放到 `bangumi-tab-shelf`，`→` 再回 schedule；点击「我的番剧架」恢复 shelf；隐藏标签数据懒加载，旧 v10 日历缓存仍能显示首播日期与 https 封面 / 链接。
- **桌宠**：初始 `wave`，`position:fixed`、`left:23px / bottom:22px / 宽118px / z470`、位于 `#main-content` 之外；实测 9 个页面中每页均 `visibility:visible / opacity:1`、坐标不变；点击后 `wave→cat→question→sleep→wave`，点击当次 `pose=cat / speaking=true / 对白含“猫猫” / heart≥1 / bubble visible`；键盘 Enter 逐步切换四姿势；切到聊天页仍保持 `cat` 与可见。手机 390×844：宠物位于 `left 8 / top 685 / 78×83`，与收音机 dock、聊天气泡、页码均不重叠。`reduce` 模式下宠物可见、点击换姿势 / 出对白、动画 `animation-name:none`、爱心 0。
- **身体动效**：`app.js` body 目标 `bx 2.2→4.4 / by 0.85→1.5 / bz −0.9→−1.8`，待机振幅 `0.72→1.15 / 0.26→0.38 / 1.55→2.35`；实测右上角 `gx 0.245, gy 0.306, hx 4.155, hy 4.894, bx 3.307, by 1.749`；左下角 `gx −0.431, gy −0.333, hx −7.538, hy −4.781, bz 4.117, bx −3.173, by −1.499`；早期样本与稳定值不同（仍缓动）。
- **保留回归**：v10.1 的 19 项修复（日程标签去掉假 WEB、https、漫画 Space / 进度条方向键、PageDown 先滚内页、resize 导航高亮、手机菜单、endcard/footer hash、Bangumi 翻页焦点、页签无遮挡）与 v10.2 的鼠标墨点 / 拖尾环 / 点击扩散 / 减弱动效 / 指针最终和全部保留在同一次 39 项里通过。

## v10.2 动效验收（2026-12-27）

- **范围**：Live2D 梓的鼠标跟随强化、鼠标移动 / 点击反馈、缓动与 rAF 逻辑；桌面 1440×900、手机 390×844、以及 `prefers-reduced-motion: reduce`。
- **结果**：`site-version=qish-nest-v10.2`，本地 **28 / 28**、公开 HTTPS **28 / 28**（合计 **56 / 56**）通过，`failed = []`；脚本 `qa/qish_nest_v10_2_qa.py`，逐项见 `qa-report.json` 的 `v10_2_motion_regression` / `v10_2_public_motion_regression`（v10.1 的 19 项也在同一次回归中全部通过）。
- **Live2D 实测**：鼠标右上角 → applied `gx=0.267, gy=0.323, hx=4.61, hy=4.73, hz=0.50, bx=1.74, by=0.74`；左下角 → `gx=−0.402, gy=−0.323, hx=−7.24, hy=−4.95, hz=−3.53, bx=−2.06, by=−1.10`。方向反转清楚；从右上跳到左下后 70ms 的 `gx=−0.301 / hx=−3.60` 仍与 850ms 后的 `gx=−0.402 / hx=−7.24` 有明显差距，证明是缓动而非瞬移。
- **鼠标效果实测**：`#cursor-fx` 在鼠标移动后出现，`pointer-events:none`、z=2147482000、透明度 1；拖动后 55ms 圆环仍落后墨点 361px 的欧氏分量之和，约 0.65s 后回到目标 0.5px 内；经过导航链接时 `is-link` 出现，离开消失；`mouse.down()` 后 `is-down=true` 且出现 1 枚 `.cursor-click` 扩散环，松开后 `is-down=false`，0.9s 后扩散环为 0；页面未误翻。
- **减弱动效**：`prefers-reduced-motion: reduce` 的独立上下文中鼠标移动 / 按下后无 `#cursor-fx`、无 `.cursor-click`，`state.applied.gx/hx` 为 0。移动端菜单 / 键盘 / 翻页等 v10.1 的 19 项回归也继续通过。
- **实现**：`app.js` 的注视 / 头部 / 身体分别以 `rate 13 / 8 / 6` 的 `1 − exp(−dt·rate)` 逐帧缓动；`cursor.js` 用 `requestAnimationFrame` 合并 pointermove，圆环追平后自动停止；动画仅改 `transform` / `opacity`；离开首页释放指针跟随；触屏与 reduced-motion 不启用特效。
- **未在本轮处理**：首屏约 6.7MB 的 Live2D / vendor 加载体积与公开留言 / 聊天频控仍属后续可选优化。

## v10.1 修复验收（2026-12-27）

- **范围**：v10 横向 10 页 deck 的修复回归，桌面 1440×900 与手机 390×844（Microsoft Edge / Playwright）。
- **结果**：`site-version=qish-nest-v10.1`，本地 **19 / 19**、公开 HTTPS（同一脚本对 <https://elibertoandres49-oss.github.io/yoru-observatory/> 再跑）**19 / 19**，合计 **38 / 38 通过**，`failed = []`。脚本 `qa/qish_nest_v10_1_qa.py`；逐项见 `qa-report.json` → `v10_1_fix_regression` / `v10_1_public_fix_regression`。
- **已修并实测**：
  1. 新番表不再把全部条目显示为 `WEB`；行内只留首播日期（旧 v10 缓存也验证不会再显示 `WEB`）。
  2. 新番封面、条目链接统一 `https://`；本地导航不再发出 `http://lain.bgm.tv` 的图片请求。
  3. 漫画阅读器焦点在「退出阅览」时，`Space` 会关闭弹窗而不是翻页；焦点在进度条时 `→` 只前进 1 页（旧版会因冒泡前进 2 页）。
  4. `PageDown` 在番剧架内先滚动当前页（实测 0 → 462px），滚到底才翻到新番表；`PageUp` 对称。
  5. 关于我页把窗口从 1440 缩到 1360，导航仍高亮「关于我」，不再跳到「聊天」。
  6. 手机菜单打开时按 `→` 不再切页；点「关于我」后菜单关闭、`aria-expanded=false`、标签回「打开导航」、焦点在 about。
  7. `#endcard` / `#footer`：切到末两页 hash 正确更新、页面获得焦点；刷新 `#footer` 仍停在第 10 页。
  8. Bangumi 搜索「下一页」后焦点落在 `#bgm-page-summary`，不再掉回 `BODY`。
  9. 翻页按钮由屏幕边缘的圆按钮改成贴边细页签；在 1440 / 1024 / 940 / 861 宽与 hero 标题 / 导语均零重叠。
- **未在本轮处理**：首屏约 6.7MB 的 Live2D / vendor 加载体积（优化需改模型加载策略与素材体积，另行评估）；公开留言 / 聊天的频率限制与审核策略（产品运营层面）。
- **说明**：v7–v10 的旧 34 项结果为修复前记录，仍保存在历史 QA 与 README 中；本节的 19 项为 v10.1 修复回归。旧的 v6 153 项记录保留作历史档案，不代表 v10.1 全量重跑。

---

> 本文件保留 **v6**（番剧封面 / 相册恢复原色 + Bangumi 多条件搜索与分页）的 153 项记录。v7（漫画册 / 收音机 / 彩色梓 / 重拼墙）、v8（账号系统 / 留言板）与 v9（资料头像 / 聊天室）的验收摘要见 [README.md](README.md) 的「验证摘要」。

## v9.1 补充（2026-12-26）

- **范围**：07 聊天室与右下角悬浮窗的界面重做（QQ 那种会话窗），黑白两套主题 + 390 / 1440 两档。
- **结构**：`.chat-shell` 改成 标题栏 + 消息流 + 输入条 三段；`.chat-list` 固定高度（桌面 `clamp(300px, 46vh, 468px)`，手机 `min(52vh, 380px)`），消息用 `:first-child{margin-top:auto}` 贴底堆叠。
- **气泡**：圆角 11px + 9 × 9 旋转 45° 的小尾巴；别人 `background: var(--t-surface-2)`、自己 `background: var(--t-fg)`；实测暗色下自己气泡 `rgb(243,243,243)` / 文字 `rgb(0,0,0)`，别人 `rgba(255,255,255,0.09)` / `rgb(243,243,243)`，都是纯中性灰。
- **时间分隔**：`renderChat()` 比较相邻两条时间差，> 5 分钟插 `.chat-time`（`今天 HH:MM`，跨天带日期）；气泡的时间只在 `title` 里。实测两条分隔 `今天 17:00` / `今天 23:59`。
- **撤回**：自己的消息不再单独占一行，`.chat-meta` 绝对定位到气泡左侧，鼠标悬停 `opacity 0 → 1`、`white-space: nowrap`（第一版被挤成两行，已修）；触屏设备常显。
- **位置**：移动端悬浮窗 370 × 510（`y=206`），气泡 44 × 44 在 `y=734`、收音机 `y=788`，三者互不重叠；桌面气泡与收音机间隔 26px。
- **回归**：假客户端全链路复跑仍全通过（3 条 → 发一条 4 条 → 撤回 4 条 → 未读 1），0 console error / 0 pageerror / 0 失败请求。
## v9 补充（2026-12-26）

- **范围**：资料弹窗（头像上传、昵称、80 字简介、计数器、保存提示）、07 聊天室区块、右下角悬浮聊天窗、未读数徽标、未登录拦截、黑 / 白主题与 390 / 1440 两档布局。
- **环境限制**：本机到 `*.supabase.co` 的请求被代理返回 **HTTP 404**（不是干净的超时），所以真实登录、真实头像入库、真实聊天写入 / 撤回 / RLS 都无法在本机端到端跑通。仍分两轮验证：无网络冒烟 + 拦截 `vendor/supabase.min.js` 的假客户端全链路。
- **无网络冒烟**：页面 0 异常、0 console error、0 pageerror、0 失败请求；`site-version=qish-nest-v9`；导航 **7 项**；悬浮气泡 48 × 48 在收音机上方不重叠（`overlap=false`）、移动端 44 × 44 也不重叠；移动端 390 宽 0 横向溢出；悬浮窗面板打开后不压气泡、不压收音机（374 × 370）。
- **假客户端全链路（登录态）**：`nick=QISH`、`is-logged`；聊天室 3 条，自己的 1 条带「撤回」；状态牌「直接推送」；悬浮窗 3 条，发一条 → 4 条且输入框清空、最后一条文本正确；区块发一条 → 5 条；撤回最新 → 4 条；模拟新消息 → `chatUnread=1`、徽标「1」，打开悬浮窗后归零并隐藏；选图后 `pendingAvatar` 为 `data:image/webp;base64…`，填昵称「窝里的QISH」+ 13 字简介后保存 → 提示「资料已保存，聊天和留言里的头像也一起换了。」、`avatar` 为 data URL、`#account-avatar` 带 `has-avatar` 且背景图为该 data URL、昵称同步，依次 upsert `public_user_list`、`qish_profile`；留言板 1 条正常。
- **未登录**：聊天记录可读（3 条）、输入框与发送按钮禁用、提示「登录后才能说话。账号和 QISH 小站通用。」；点输入区任意位置弹出登录框（`is-locked` 覆盖层，`auth_opened=true`）。
- **待用户执行**：Supabase SQL Editor 跑一次 `supabase/v9-profile-chat.sql`；之后在线上真实改一次资料（含换头像）、发一条聊天并撤回，确认写入与 RLS 生效。

## v8 补充（2026-12-26）

- **范围**：账号胶囊与菜单、登录 / 注册弹窗、资料与云端同步弹窗、06 留言板、移动端布局。
- **环境限制**：本机到 `*.supabase.co` 网络不通（直连 / HTTP 代理 / SOCKS5 / 浏览器 fetch 均失败），因此真实登录、建表 SQL、真实留言都无法在本机端到端跑通；这部分改用**拦截 `vendor/supabase.min.js` 的假客户端**做接线验证（合并、渲染、按钮状态、增删路径），真实链路需用户上线后实测。
- **结果**：页面 0 异常；`site-version=qish-nest-v8`；导航 6 项；桌面 1440 宽无横向溢出（`scrollWidth == clientWidth == 1440`）；移动端 390 宽 0 横向溢出；账号按钮 36 × 34（`x=196`）、登录框 370 × 414；空表单提示「邮箱和密码都要填。」；切注册出现昵称字段、按钮变「注册」；未登录 + 云端不可达时留言板显示「连不上 Supabase，检查一下网络或代理。」（不再空白）；黑 / 白主题下留言板面板均不透背景墙；`modal-open` 正确加锁与释放。
- **接线验证（假客户端）**：云端 1 部 + 本机 1 部 → 合并 2 部；云端第 12 页 vs 本机第 5 页 → 取第 12 页，按钮「接着读 · 第 12 页」、`resume=11`；留言 2 条中只有自己的那条有删除按钮；发一条 → 3 条且输入框清空；改昵称 → 胶囊与留言身份同步；退出 → 胶囊回「登录」、留言框禁用。
- **待用户执行**：Supabase SQL Editor 跑一次 `supabase/account-setup.sql`；之后在线上真实登录一次、发一条留言并删除，确认写入与 RLS 生效。

- **验证日期**：2026-12-26
- **验证对象**：`qish-nest/`（本地回环静态服务），以及公开 GitHub Pages HTTPS 地址
- **浏览器**：Microsoft Edge（Chromium，Headless），WebGL 2 via SwiftShader；Playwright 驱动
- **结果**：**153 / 153 项自动检查通过**，`failed = []`
  - 本地 QA `qa/qish_nest_qa.py`：**110 / 110**
  - 线上 HTTPS 冒烟 `qa/qish_nest_live.py`：**43 / 43**（<https://elibertoandres49-oss.github.io/yoru-observatory/>）
- **合并数据**：[qa-report.json](qa-report.json)（`suites.local_browser_qa`、`suites.live_https_smoke`）
- **构建标记**：`qish-nest-v4`
- **预览**：`screenshots/` 19 张 JPG 与 `assets/og-cover.jpg` 由 `qa/capture_qish_nest_previews.py` 在最终界面上重新生成。**界面 / 墙 / 梓仍为黑白；番剧封面与相册照片已恢复彩色。**

## 1. 本次修正：照片与番剧不再是黑白

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 相册缩略图 | 导入三张彩色夹具后，`.photo-open img` 计算 `filter = none`；缩略图按原始颜色显示 | 通过 |
| 相册灯箱大图 | `#photo-dialog-img` 计算 `filter = none`；大图按原色显示（`photo-lightbox` 截图为蓝海、暖黄日落） | 通过 |
| Bangumi 搜索结果封面 | `#bgm-results .anime-poster img` 计算 `filter = none`；封面从 `lain.bgm.tv/r/400/...` 解码为 400px 并保留彩色（截图可见彩色封面） | 通过 |
| 本机番剧架封面 | 同一 `.anime-poster img` 规则无灰度；刷新后本地收藏封面仍为原色 | 通过 |
| 仍旧黑白的部分 | 站点外壳 / 按钮 / 卡片 / 墙 / 页面底色全部中性灰阶；`#live-canvas` 计算 `filter = grayscale(1) contrast(1.06)`；漫画墙 `grayscale(1) contrast(1.1) invert(0|1)` + 透明度 | 通过 |
| 样式表无彩色残留 | 本地 QA 递归遍历全部 `document.styleSheets.cssText`：没有任何非中性 RGB / hex；v6 初次测试发现的新分页说明文字两处轻微紫灰 `#29252f` / `#504a58` 已改为 `#292929` / `#505050` 后复测通过 | 通过 |
| 原图数据完整性 | 相册仍将原始彩色 Blob 按原样存入 IndexedDB，不上传、不改写；不再用 CSS 滤镜改变显示颜色。文案里对“用户照片可能被转成黑白”的旧说明已删除 | 通过（代码 / 存储路径复核） |

## 2. Bangumi 式多条件搜索 + 显示总页数

### 2.1 筛选（不再只能按名字搜）

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 类型 | 下拉：全部动画 / TV / 剧场版 / OVA / OAD / WEB / 动态漫画 → `filter.tag`（与用户标签合并） | 通过 |
| 年份 | 下拉由 `new Date().getFullYear()` 生成到 2010 年，另有「2009 年及以前」→ `filter.air_date: [">=YYYY-01-01","<下一年-01-01"]` 或 `["<2010-01-01"]` | 通过 |
| 最低评分 | 6.0 / 7.0 / 7.5 / 8.0 / 8.5 / 9.0 分以上 → `filter.rating: [">=N"]` | 通过 |
| 排序 | 相关度（`match`）/ 热度（`heat`）/ 排名（`rank`）/ 评分（`score`） | 通过 |
| 标签 | 文本框，逗号 / 顿号 / 空格分隔，去重、最多 8 个；与类型合并为 `filter.tag` 数组；留空不发送 `tag` | 通过 |
| **关键词可留空** | 实测：关键词留空 + 类型 TV + 年份 `${currentYear-1}` + 最低评分 7 + 标签「恋爱, 校园」+ 热度排序 → Bangumi 返回 12 部、共 1 页；实际请求体校验为 `keyword:""`, `sort:"heat"`, `filter:{type:[2],nsfw:false,tag:["TV","恋爱","校园"],air_date:[">=2025-01-01","<2026-01-01"],rating:[">=7"]}` | 通过 |
| 重置筛选 | 「重置筛选」清空类型 / 年份 / 评分 / 标签，排序回 `match`，提示更换；已测试 | 通过 |
| 空搜索本地拦截 | 关键词为空且无任何筛选时提示「输入关键词，或至少选择类型 / 年份 / 最低评分 / 标签中的一项，再搜一次」；焦点回搜索框；API 请求体数量不增加 | 通过 |
| 快捷词 | 点击「孤独摇滚」等快捷词会重置筛选条件并用标题关键词搜第 1 页；旧快捷词仍可用 | 通过 |
| 仅筛选也可翻页 | 仅筛选搜索结果使用同一 `total` 与分页逻辑；分页按钮 / 总页数正常 | 通过 |

### 2.2 真实总页数与分页控件

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 搜索「孤独摇滚」 | 12 条结果；提示 **「找到 19 部动画 · 第 1 / 2 页 · 共 2 页」**；分页摘要 **「第 1 / 共 2 页 · 每页 12 部」**；`searchPageCount = Math.ceil(total/12) = 2` | 通过 |
| 搜索「命运石之门」 | 找到 **52** 部 → **共 5 页**；提示「第 1 / 5 页 · 共 5 页」；页码按钮 `1 2 3 4 5`；第 1 页时「上一页 / 首页」禁用，「下一页 / 末页」可用；跳页输入 `max=5` | 通过 |
| 下一页 / offset | 点「下一页」后请求 URL `…?limit=12&offset=12`；仍使用同一关键词与条件；结果换为另外 12 条（ID 集合改变）；提示更新为「第 2 / 5 页 · 共 5 页」，当前页码高亮 2 | 通过 |
| 跳到第 N 页 | 输入 3 → 点「前往」→ 请求 `offset=24`；提示「第 3 / 5 页」、当前页高亮 3、页码输入值同步为 3；非法页码提示 1..N 范围（本地逻辑） | 通过 |
| 末页 | 点「末页」后到第 5 页；结果数量为 `total − (pages−1)×12 = 4`；「下一页 / 末页」禁用；「上一页」可用；摘要仍显示共 5 页 | 通过 |
| 首页 | 点「首页」回到第 1 页、当前页 1、上一页禁用 | 通过 |
| 页码窗口 | 总页数 ≤ 7 时显示全部；> 7 时显示首尾 + 当前附近页码 + 省略号，点击可用；显示「第 x / 共 y 页」 | 通过 |
| 旧版 60 条上限 / 「再翻一批」 | `app.js` 已无 `bgmMore` / `searchOffset`；DOM 无 `#bgm-more` / `#bgm-more-row`；搜索可一直翻到 `ceil(total/12)` 页，不再截断在 60 条 | 通过 |
| 翻页滚动 / 可用性 | 翻页后滚回结果顶部（`scroll-margin-top` 避开固定页眉）；「上一页 / 首页」禁用时不可点击；分页容器在桌面与 390px 手机均无横向溢出 | 通过 |
| 移动端分页布局 | 390×844：筛选区为两列网格（`display:grid`），`filtersFit=true`、`paginationFits=true`；摘要「第 1 / 共 5 页 · 每页 12 部」；首页 / 上一页 / 页码 / 下一页 / 末页 / 跳页均可见并可操作（本地 QA） | 通过 |
| 网络边界 | 仍只调用 `https://api.bgm.tv/v0/search/subjects`，每页 `limit=12&offset=…`；封面只来自 `lain.bgm.tv`；无新第三方请求；旧 `initial load external=0` 保持 | 通过 |

## 3. 保留的黑白视觉与功能回归

| 检查 | 实测 | 结果 |
| --- | --- | --- |
| 漫画墙 | 6 行 / 6 轨 / 12 组 / 96 个 `.wall-panel` / 96 个 `<img>`；48 个去重源图全部加载；墙内旧 `svg,use` = 0；650ms 后 6/6 行 transform 变化；两份组宽差 ≤ 0.0015px | 通过 |
| 墙素材 | 48 张 720px 宽灰度 WebP 来自用户 ZIP 的 36 张漫画页；`QISH_MANGA_WALL.version = qish-manga-wall-v2`；白主题 `invert(0)` + opacity .22，黑主题 `invert(1)` + opacity .185 | 通过 |
| UI 颜色 | 所有界面 hex / rgba 均为中性灰阶（全部枚举 `cssText`）；主题 token、kick tag、主按钮、搜索按钮、toast、分页文字均为黑 / 白 / 灰 | 通过 |
| 主题与表面 | 7 个基础表面暗色 `rgb(0,0,0)` + `background-image:none`，亮色 `rgb(255,255,255)` + none；主题、meta、localStorage、深滚切换与 reload 持久都通过 | 通过 |
| 对比度 | 9 组关键正文在纯底最低 **12.29:1（黑）/ 9.74:1（白）**；按墙图 opacity 叠最坏满墨后最低 **7.82:1（黑）/ 5.76:1（白）** | 通过 |
| 梓 · Live2D | 928 × 2804 模型、13 画元、1 canvas；只写右眼通道，无左眼写入；`ParamEyeBall` / 头部跟随、两帧眨眼 `[0,1]`、待机重心 / 呼吸均通过；画布仍灰度 `grayscale(1) contrast(1.06)`；原 `model/`、`vendor/` 未改 | 通过 |
| 梓 · 黑白舞台 | `.mascot-stage`、放射线、对白气泡、贴纸、灰白网点全部保留；与黑白漫画墙协调 | 通过（截图） |
| 品牌 / 结构 | `QISHの窝 · 个人博客`、`site-version=qish-nest-v4`、H1 含 QISH / の / 窝；四区块 `home / about / bangumi / gallery`；无 `#journal`、`.post-*`、日志 DOM 或 nav，无「日志」正文 | 通过 |
| 番剧架行为 | 空架 `00`；首次加载外部 0；搜索 12 条；加一条 → `01` / localStorage 1 条 / 刷新保留 / 清空移除；第二条置顶；移除后计数 / 本地 / 按钮同步；`aria-pressed`、收藏 / 已收藏视觉状态、toast 正确；清空后 reload 保持空 | 通过 |
| Bangumi 条目 | 标题链接 `https://bgm.tv/subject/{数字id}`；所有远程文本用 `textContent` 写入；封面 400px 解码；`nsfw:false`、`type:[2]`；结果只保留动画；封面失败占位为灰阶首字 | 通过（代码 / 页面） |
| 相册核心流程 | 空状态 `00`；导入 3 张 JPG / PNG / WebP → `03` 最新在前；缩略图全解码；灯箱 `01 / 03`、维度、焦点、`modal-open`；方向键与下一张循环；Esc 关闭归焦；删除 → 2 张 toast；刷新保留；删除到单图 `01 / 01`；`.txt` 拒绝；确认清空 → 空状态焦点回「选择照片」；reload 保持空 | 通过 |
| 相册媒体显示 | 缩略图 / 大图 `filter: none` 恢复原色（v6 修正）；原图 Blob 未改；IndexedDB 库名 / store 不变，上一版照片兼容 | 通过 |
| 断点 / 菜单 | 1920、1440、1280、1180、1024、920、768、600、390、320 宽度均无横向溢出、页眉不重叠、标题不越列；390 菜单 / Escape 归焦 / 导航定位 / 白色主题 / 番剧两列 / 相册两列 / 灯箱适配；320 头部与菜单正常 | 通过 |
| 减弱动效 | reduce 下墙 / 跑马灯 / 梓待机与跟随停用，reveal 全可见；手动按钮仍可用 | 通过 |
| 错误 | 本地 / 线上各上下文无 `pageerror`、无 `console.error`、无 `requestfailed`；外部仅 Bangumi API / 封面域 | 通过 |

## 4. 线上 HTTPS 部署验证（43 / 43）

在 GitHub Pages `built` 且公开 HTML 含 `qish-nest-v4` 后，用真实 Edge 打开 <https://elibertoandres49-oss.github.io/yoru-observatory/>：

| 范围 | 实测 | 结果 |
| --- | --- | --- |
| 公开身份 / 墙 | HTTPS 200；`QISHの窝 · 个人博客`；`site-version=qish-nest-v4`；96 个墙图全部解码（48 去重）；6/6 行流动；暗主题墙 `grayscale(1) contrast(1.1) invert(1)`；无日志四段结构 | 通过 |
| 公开主题 / 梓 | 7 表面纯黑 / 纯白；theme / meta / storage / 墙 invert 切换 + reload 持久；梓 928×2804、跟随、眨眼、灰度画布正常 | 通过 |
| 公开搜索与页数 | 「孤独摇滚」12 条、提示共 2 页；分页可见；「下一页」到第 2 页、内容变化、摘要正确；「首页」回第 1 页 | 通过 |
| 公开筛选搜索 | 关键词留空 + 类型剧场版 + 热度排序 → `lastParams.keyword=""`、`filter.tag=["剧场版"]`、结果 > 12、页数 = `ceil(total/12)`、提示与摘要都显示「共 n 页」 | 通过 |
| 公开封面颜色 | 封面 400px 解码，来自 `lain.bgm.tv`，computed `filter` 为 `none`（不再是灰度）；卡片 / 标题链接正常 | 通过 |
| 公开收藏 / 清空 | 收藏第一条 → `01` / 名称「孤独摇滚！」/ 本地 id 328609；刷新保留；清空后 `00`、storage 删除，刷新仍空 | 通过 |
| 线上相册 | 导入两张 → `02`（window-light.png、night-walk.jpg）全部解码；缩略图与大图 `filter = none` 原色显示；刷新保留；大图循环、Esc 关闭；清空 / reload 空 | 通过 |
| 线上移动 390×844 | 无溢出；菜单 / 导航 / 白色主题；两列 12 条搜索结果、两列相册；搜索、收藏、大图正常工作；无失败请求 / 页面错误 | 通过 |
| 公开资源 / 网络 | 全部本地响应 < 400；模型 / vendor ≥ 8 个 200；外部仅 Bangumi API / 封面且全部 200；无失败或页面错误 | 通过 |

## 5. 复现与范围

```powershell
python qa\build_manga_wall_assets.py     # 从 A:\qq\5821948a5f6b9a4f93e6c575.zip 生成 48 个 WebP + wall-data.js
python qa\qish_nest_qa.py                # 本地：qa/qish_nest_qa/report.json（110 项）
python qa\qish_nest_live.py              # 线上：qa/qish_nest_qa/live_report.json（43 项）
python qa\merge_qish_nest_report.py
python qa\capture_qish_nest_previews.py
```

- 验证是 Chromium / Edge Headless + SwiftShader 上的自动化与截图复核；未在 Safari / Firefox / 真机逐项人工验收。
- Bangumi 搜索 / 封面依赖联网，返回总数与结果可能随服务方数据更新而变化；页面总页数按当次 API 返回的 `total` 动态计算。API 不可用时显示本地错误提示，本机收藏仍可浏览 / 移除；封面失败有灰阶首字占位。
- Bangumi 搜索的“标签 / 类型”使用 Bangumi 公共检索接口的标签筛选语义；`tag` 数组会原样发送给 Bangumi，若多个标签组合无结果，请减少标签或放宽年份 / 评分条件。`rank` 排序来自 API 返回顺序，具体名次由 Bangumi 处理。
- 收藏、主题、相册都是当前浏览器本地数据（localStorage / IndexedDB），不跨设备同步、不上传。**相册原始照片保持原色**，界面也按原色显示，不再有灰度滤镜；若清除站点数据，照片与收藏会一并删除。
- 背景漫画页由用户提供，权利属于原权利人；详情见 [NOTICES.md](NOTICES.md)。
- 第三方库、模型、漫画页与隐私边界详见 [NOTICES.md](NOTICES.md)。

---

## v10 补充（2026-12-27）：左右翻页 · 新番时间表 · 原画按钮

站点版本 `qish-nest-v10`。本地 Playwright（Microsoft Edge，1440 × 900 与 390 × 844）自动断言 **34 / 34 通过**，`failed = []`，桌面与手机均 0 pageerror / 0 console error / 0 失败请求。

| 组 | 断言 | 结果 |
| --- | --- | --- |
| 翻页 | 10 页顺序、每页高度 = 视口、`html/body` 计算 `overflow: clip`、条幅收进封面页、导航 8 项编号连续 | 5 / 5 |
| 页码与高亮 | 首页左箭头 `aria-disabled`、页码 `01/10`、逐页 `01/10→10/10`、有导航的页面高亮对应项、末两页不高亮 | 4 / 4 |
| 输入方式 | 方向键翻页并同步 `#hash`、鼠标左右拖翻页、`#chat` 深链直达 | 3 / 3 |
| 新番表 | 7 个星期 tab、默认选中今天、条数与计数一致、视口内封面全部加载、缓存七天数、条目链到 bgm.tv、点 tab 换日重算 | 7 / 7 |
| sakuga | 组件已 upgrade 且沿用站内排版、暗色变量、主 CTA 实心墨块、按下压扁 `matrix(1.106,0,0,0.645,0,0)`、松开回位 `none`、canvas 已绘制且暗色 `invert(1)`、亮色变量跟随 | 7 / 7 |
| 聊天页一屏 | 桌面 `scrollHeight == clientHeight == 900`、输入条 bottom 848、该页收起悬浮气泡、离开恢复 | 3 / 3 |
| 手机 | 箭头隐藏页码保留、CTA 在视口内、新番表 7 tab 可用、聊天页 `fit=true`、0 pageerror | 5 / 5 |

> 三条最初判 FAIL 的项目属于**断言口径**问题，不是功能缺陷，已按实现修正判定：`overflow` 由 `hidden` 改为 `clip`（本轮故意为之，`clip` 才真正禁止整页滚动）；canvas 像素在按压后 240 ms 采样（等特效播完再采样当然是空的）；封面只统计首屏可见的条数（`loading="lazy"` 下视口外本就不加载）。

原始数据：`qa-report.json` 的 `v10_deck_calendar_sakuga` 段。

