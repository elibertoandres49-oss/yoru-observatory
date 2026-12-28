# QISHの窝

> QISH 的二次元小窝。  
> 用你提供的漫画素材拼成的流动黑白漫画墙 · 黑白漫画 UI · 保留原色的番剧封面、相册与看板娘梓 · 漫画册 · 窝内收音机 · 账号与聊天室 · **左右翻页** · **新番时间表**

**在线访问：** <https://elibertoandres49-oss.github.io/yoru-observatory/>

![QISHの窝 · v7 首页（梓已彩色，右下角收音机收起为胶囊）](screenshots/v7-hero-colored.jpg)

![v7 · 05 漫画册全屏阅览](screenshots/v7-manga-reader.jpg)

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

## 最新（v11.1 卡包铺 · 22 种包 · 每 2 分钟 +20 · 26 条成就，2026-12-28）

![v11.1 · 卡包铺：每 5 分钟换 6 个免费卡包；下面有 22 种包可切换](screenshots/v11_1-gacha-shop.jpg)

![v11.1 · 窝内奖杯柜：26 条成就天梯、进度条、奖杯等级与已完成标记](screenshots/v11_1-gacha-trophy.jpg)

![v11.1 · UR 揭示：S 级立绘、反色卡框、巨大 UR 水印与强化射线（等级越高停得越久）](screenshots/v11_1-gacha-ur.jpg)

![v11.1 · 全开 7 包：批次摘要、缩略立绘、错开入场与新增的十连光束](screenshots/v11_1-gacha-all-open.jpg)

- **保留用户改稿**：本次在用户昨晚改好的 v11 文案基础上继续，`卡包`、`十连`、`抽卡` 等用户新文案没有回滚。`site-version` 更新为 **`qish-nest-v11.1`**。
- **补给改为每 2 分钟给 20 包**：初始 10 个基础包；每过 2 分钟自动 **+20 个基础包**，上限 **100**。每过几个周期就补几个 20（实测 10 → 30 一周期、10 → 50 两周期）；不到 2 分钟不补；99 + 20 截到 100。底部计数 `×N` 和顶栏「卡包」同步；计时文案「距下 20 包 mm:ss · 最多 100 包」/「基础包满了 · 每 2 分钟补 20 包」。基础包之外的种类不再由基础补给提供。
- **22 种卡包（参考 ani.linxy.dev 的 pack kind 定义，根据自己的 41,899 张卡过滤）**：
  - 基础 / 稀有（R 起）/ 超稀有（SR 起）/ 黄金（固定 SSR）；
  - 动画 / 游戏 / 书籍包（按作品媒介过滤，分别 29,915 / 6,747 / 5,237 张）；
  - 1989 年及以前 / 90 年代 / 00 年代 / 10 年代 / 20 年代包（按作品年份）；新番包（2020 后）/ 热门作品包（前 100 部）/ 经典老番包（2000 以前）；
  - 女性包 / 男性包；战力 / 智力 / 羁绊 / 魅力 / 幸运包（该属性 ≥85 的角色，共 150 多张，均为 SSR/UR）。
  - 每种包有独立权重（N/R/SR/SSR/UR）与过滤；抽卡时只会在该包实际有卡的稀有度之间按权重抽，不跨界；比如黄金包必 SSR、稀有包没有 N、年代包只出对应年代。卡包 / 卡池说明显示该包的角色数、可能稀有度区间与筛选类型。
  - 卡面会随种类切换：名称（如「动画包」「战力包」）、大字印记（动 / 战 / 金…）、副标题的卡数和稀有度、卡包外框纹样；长名自动缩字号，避免「1989年及以前包」撑破卡包。
- **卡包铺（5 分钟货架）+ 我的卡包**：新增第 4 个 tab「卡包铺」。每 5 分钟用时间槽生成 **6 个不重复的免费卡包**（普通 30 / 蓝 12 / 紫 6 / 金 2 权重），每个点「领取」加 1 个进此种类库存并标记「已领取」；过期货架在下一次 tick / 重载时自动换新并清空已领取。页面下方「我的卡包」列出全部 **22 种**包的 `×数量`、概率区间与说明；有库存的可以「去开」，直接切到开卡包页并同步当前卡包。新增 `trophy.n.market`（在卡包铺领取次数）。
- **成就 / 奖杯系统（26 条天梯，123 个可达成等级）**：新增第 5 个 tab「成就」。参考 ani.linxy.dev 的 `STEPS` 天梯 + 奖杯分级（白→蓝→紫→橙→彩虹），并根据本卡池数据把「编年 / 尝鲜」等上限裁到实际可达。包含：开包 5 级、收藏 5 级、R/SR/SSR/UR、全家福（五种稀有度）、环游（作品数）、同好会（同作品角色数）、全收集（整部作品集齐）、穿越（五个年代最少各多少）、怀旧 / 新番 / 编年、心头好（收藏数）、尝鲜（开过几种包）、豪气（十连次数）、淘金（黄金包）、识货（稀有类包）、常客（卡包铺领取）、夜猫子 / 早起（时段）、常来（连续天数）、欧气（连续 R+ 包）、双喜（一次十连 2 张以上 SR）、奖杯（总成就数）。
  - 数据自动从收藏 / 开包记录推导：作品年份 / 作品数 / 年代均衡 / 稀有度 / 收藏 / 连续天数 / 时段 / 十连质量等；`trophy.seen` 持久化进度。
  - 每一条有名字、当前目标、进度条、已亮格子、`已达成 n/总数` 与 0–4 级奖杯徽章；总进度头显示「已达成 X / 123」（实测第一包是 尝鲜；解锁一 UR 后是 UR→1 / 尝鲜→1，共 2/123）。新成就从右侧滑入黑色奖杯 toast（连续解锁排队展示），关闭后不重复弹出。
  - 成就进度不因刷新丢失；旧 v1/v2/v10.9 存档迁移后若已有记录，第一次加载静默记账（不刷屏），之后再新解锁才提示。
- **动效继续加强（按 ani 的档位节奏）**：N 卡 1.1s、R 1.5s、SR 2.1s、SSR 3.2s、UR **4.4s** 的揭示 FX 保持（UR 原来只有 1.5s）；UR/SSR 在环脉动后叠「呼吸」环；十连揭示顶部多一道 **光束扫过**（`gacha-ten-beam`）；十连卡片按 55ms 错开（`gacha-ten-in`）；开包前 720ms 抖动 + 光环旋转、3D 翻牌、闪白、巨字、品质 pop、立绘与上卡后的 UR 强化射线、卡包色纹切换、成就 toast 滑入全部保留。`prefers-reduced-motion: reduce` 继续关闭关键帧。
- **更新存档**：`localStorage["qish-gacha-v1"]` → **version 3**：`packs` 从数字升级为 `{base:10, ...}` 分种库存，新增 `currentPack`、`trophy`（seen / n / kinds / streak / hot / initialized）、`shelf`（slot / offers / claimed）。旧的 v1/v2 数字 packs 自动迁成 `base`，收藏 / 图鉴 / 收藏夹 / 重复数不改；`opened` 与图鉴保持兼容。
- **修掉的 bug**：① 上版全开后去卡包铺选包再切回「开卡包」会停在十连结果、卡包按钮不可见（`pickKind` 现在强制回到 pack 子视图，实际已复现并修复）；② 每个包种独立扣库存，切包或十连不再扣错；③ 满包/切换 / 跨多周期补给与 100 上限；④ 旧版 numeric packs 迁移；⑤ 长卡包名排版；⑥ 上一包的旧 `trophy.seen` 不重弹 / `opened` 一致。
- **QA**：新脚本 `qa/qish_nest_v11_1_qa.py` 共 **49 项**，本地 **49 / 49**、公开 HTTPS **49 / 49**（合计 **98 / 98**）通过。覆盖：22 种包注册 / 卡数 / 稀有度、每 2 分钟 +20 与两周期累计、不到时点不补、100 封顶、卡包铺 6 个货架包 / 领取 / 切包 / 去开、5 分钟槽轮换、十连扣 10 包 / 十连 UR / 十连成就计数、黄金与战力包过滤（战力 ≥85）、26 条成就天梯 + 进度 + toast、UR 解释动画 + 立绘、全开 / 查看 / 详情、保存 / 刷新恢复、390px 移动端 5 个 tab / 卡包铺两列 / 成就一列无溢出。因本机多次 reload 后 Live2D 偶发 WebGL context 日志，本专项 QA 把 `QISH mascot Live2D / WebGL2RenderingContext / pixi-live2d` 这类日志排除在 gacha 错误袋外（其他 pageerror / console.error / requestfailed 仍会失败）；旧版全站回归脚本不再作为本次验收计数。
- **仍未接入**：ani 的作品专属包 / 前世回忆 / 同名之缘 / 名人包 / 国家包 / 战士包（需要作品标题、打字输入、名人榜等额外数据与逻辑），星辰兑换商店、每日礼物、随机货架刷新、分享、存档导入导出、完整音效。成就中的部分 ani 项（等级、天赋、角色属性全项、最欧/最强排名等）未搬；本版 26 条按本卡池现有数据可计算。角色立绘仍从 ani-img 图床实时加载；卡片文字与立绘权利归原权利人。

## v10.9 按 ani.linxy.dev / 100bcards 开包流程重做（2026-12-27）

![v10.9 · 开启第一包后回到卡包堆：×9、下一包补给倒计时，第一包之后才出现全开 / 基础包十连](screenshots/v10_9-pack-stack.jpg)

![v10.9 · 按住卡包向右拖动封口：拖动进度条实时填充，拖满后撕包](screenshots/v10_9-drag-pull.jpg)

![v10.9 · 基础包十连结果：每个卡位都有立绘，N 普通品质、NEW/重复与批次摘要](screenshots/v10_9-ten-settled.jpg)

- **这次按照 ani.linxy.dev 的实际开包流程补齐，不是上一版「无限直接撕」的简化抽卡**：对照 [ani.linxy.dev](https://ani.linxy.dev/) 线上交互，并参考 [100bcards · 1000亿分之一](https://github.com/eric-thy/100bcards)（MIT，Copyright © 2026 eric-thy）的 pouch 开包 / 库存 / 全开 / 十连逻辑移植改写。许可全文随包放在 `assets/gacha/LICENSE-100bcards.txt`，来源与边界见 `assets/gacha/THIRD_PARTY.md`。**没有使用 100bcards 的任何人类资料、像素头像、卡面或文案**；仍是原来的 41,899 个二次元角色与 ani-img 立绘。
- **卡包库存与开包顺序**：初始 **10 个基础包**（顶栏「卡包」与卡包下方 `×10` 同步），每个基础包 1 张卡。第一包之前是 fresh 状态：只显示卡包，`全开` / `基础包十连` 隐藏（与 ani 的 `body.fresh` 一致）；点卡包（或按 Enter）打开第一包，**首包必 N**，抽完库存变 `×9`。
- **下一包 = 回卡包堆，不是自动再抽**：揭示卡后点「下一包」回到卡包堆，看到剩余 `×9` 与提示；要再开需要再点/拖卡包。**第一包之后才出现「全开」**；**只有持有 ≥10 包且已经开过包时，才出现「基础包十连」**。这两条与 ani 的 `allOpen` / `baseTen` 显示条件一致。
- **点击或向右拖开**：卡包按钮 `aria-label="点击开包，或向右拖动封口"`（与 ani / 100bcards 一致）。支持鼠标、触摸和键盘 Enter：指针按下往右拖，`--tear` 从 0→1、卡包下方进度条实时填充，拖过 90px 就撕开（卡包抖动 + 旋转光束动画仍然保留，再进入翻牌 / 闪白 / 扩环 / UR 巨字与品质动画）；未拖满松手回到原位，不会误触点击开包。拖完会自动屏蔽浏览器随后派发的 click，避免一拖出两张。
- **全开 / 基础包十连 / 补给**：
  - **全开**：一次把手上剩余的所有基础包抽完（实测 7 包 → 7 张结果卡、opened 10、packs 0，摘要「全开 7 包：NEW 1 张 · 重复 6 张 · 最高 N 普通。」），结果用十连卡格展示（60ms 内错开入场、每张都有立绘）。
  - **基础包十连**：需要 ≥10 包；实测消耗正好 10 包、出 10 张（强制 UR 时全部 UR，品质摘要「最高 UR 极稀有」）、opened 20、packs 0。持有不足 10 包时隐藏/禁用。
  - **每 2 分钟补 1 个基础包，最多 10 个**（对应 ani 说明里的「基础包每 2 分钟可以领一次」）：卡包堆有「距下一包 mm:ss · 最多 10 包」倒计时；每 10 分钟后不需要刷新，页面每秒 tick 自动补包并写入 localStorage；卡包 0 时卡包按钮禁用，提示「卡包用完了，下一包补给还要 mm:ss」，全开 / 十连隐藏；重新装满 10 包后十连按钮才会再次出现。实测把 `lastRefill` 设为 120.5 秒前并重载后，packs 从 0 变为 ≥1，全开重新出现、十连隐藏。
- **存档兼容**：`localStorage["qish-gacha-v1"]` 升级为 `{version:2, opened, packs, lastRefill, cards, order, fav, duplicates}`；v10.8 的 `version:1` 旧存档读入时会给 10 个基础包并保留原有图鉴 / 收藏 / 重复计数。抽完整页仍只在本机，不登录、不上传。
- **回归**：`site-version=qish-nest-v10.9`；`qa/qish_nest_v10_9_qa.py` 共 **97 项**，本地 **97 / 97**、公开 HTTPS **97 / 97**（合计 **194 / 194**）通过。新增覆盖：fresh ×10 初始状态 / 一包之后 ×9 / 全开出现 / 十连在 <10 包时隐藏、点击开第一包后消耗 1 包、下一包返回卡包堆、鼠标右拖 35px 的进度与 110px 开 UR、全开 7 包批次统计、强制 UR 下十连出 10 UR、十连消耗 10 包、2 分钟补给。旧有卡面立绘、品质、动画、图鉴 / 收藏 / 详情、刷新恢复、11 页 9 导航、06 只留种类、桌宠 / Live2D / 指针 / reduced-motion 全部回归通过。
- **边界**：这一版补齐了 ani 的开包主流程（库存、点击/拖动、下一包、全开、十连、2 分钟补给），但 **市场 5 分钟轮换货架、每日 3 份礼物、奖杯 / 等级 / 宝箱、分享 / 存档导入导出等外围系统尚未接入**；卡池仍是基础包，概率未随等级变化。也没有把原站 3D 卡包、完整音效或图鉴图片下载进站；角色立绘仍从 ani-img 实时外链。存档默认仍是一个 10 包初始堆，清 `qish-gacha-v1` 可重置。

## v10.8 角色立绘 + 开卡动画 + 品质层次（2026-12-27）

![v10.8 · N 卡：真正的角色立绘 + 大号「N · 普通」品质标签 + 翻牌/射线/环状揭示动画](screenshots/v10_8-gacha-reveal-n.jpg)

![v10.8 · UR 卡：反色卡框 + 巨大 UR 水印 + 更强的射线 / 闪光，品质「极稀有」](screenshots/v10_8-gacha-reveal-ur.jpg)

![v10.8 · 十连结果：每张都有角色缩略图，按 55ms 错开入场；N 卡上也带立绘](screenshots/v10_8-gacha-ten.jpg)

- **角色立绘已经上卡**：每张卡现在都有真正的角色图。图片按原站规则从 `ani-img{id%3}.linxy.dev/{id}.webp` 通过 `<img referrerpolicy="no-referrer" loading="lazy">` 实时加载（无需后端、未把 496MB 原图打进包里）；原站图床在 2026-12-27 测试时能直接取到（例如 `33535.webp` 207×577、`671.webp` 291×288）。揭示大卡、图鉴缩略卡、十连卡和详情 dialog 都使用同一张角色立绘；`alt` 写「… 的角色立绘」。如果原站图床暂时不通，卡面会显示「立绘暂未送达 · 先看文字」的回退，不把白色破图留在页面上。
- **开卡 / 翻牌动画重做**：
  - 点卡包后先进入撕包阶段（约 720ms）：卡包抖动、旋转、上浮淡出，背后的放射光束旋转（`gacha-rip` / `gacha-fx-spin`）。
  - 翻出卡片时按稀有度显示「翻牌 + 曝光 + 品质 pop」：`.gacha-reveal-card` 做 3D 翻牌飞入（`gacha-card-flip`），`.gacha-fx-flash` 闪白（`gacha-flash-bang`），`.gacha-fx-ring` 扩环（`gacha-ring-pulse`），`.gacha-fx-tier` 巨字（`gacha-tier-pop`），品质标签单独弹入（`gacha-quality-pop`）。这些动画名在 QA 里用 `getComputedStyle(...).animationName` 验证过，不只是 CSS 里写了。
  - **UR / SSR 的射线与巨字更亮**：`.gacha-reveal[data-tier]` 四档 CSS 变量从 N→UR 逐级升高，UR 的 `.gacha-fx-tier` 不透明度约 0.23（N 是 0.1），rays 为 0.7；UR 卡是反色纸卡（黑底、白边、极稀有标签）。十连的结果列表按 `--i` 每张错开 55ms 入场（`gacha-ten-in`），十张都有立绘。
  - `prefers-reduced-motion: reduce` 下这些关键帧、射线旋转与闪白全部关闭（保留静态品质底纹与图片）；`aria-live` 仍会朗读结果。
- **品质显示**：五档从低到高 **N 普通 / R 精良 / SR 稀有 / SSR 超稀有 / UR 极稀有**。卡头同时显示稀有度字母与品质中文；揭示区左侧有大号「N · 普通」标签；UR 卡框、SSR 双层阴影、SR 反色标签分别不同；概率说明也列出五档名称。卡面大号水印与质量标签让开卡一眼能看出抽到了什么品质。
- **仍然只在本机**：抽到的卡、收藏、重复次数还是 `localStorage["qish-gacha-v1"]`；角色立绘从原站图床加载，因此只给图床发送图片请求（不带 referer）；不会把抽卡记录上传到任何服务器。原站图床和角色图片的权利仍归原权利人，本站没有把立绘文件放进 `qish-nest` 包。
- **回归**：`site-version=qish-nest-v10.8`；`qa/qish_nest_v10_8_qa.py` 共 **90 项**，本地 **90 / 90**、公开 HTTPS **90 / 90**（合计 **180 / 180**）通过：新增的立绘加载（N / UR / 十连 10 张 / 图鉴 3 张 / 详情大卡）、开包抖动与光环动画、翻牌 / 闪白 / 扩环 / 巨字 / 品质 pop 的 animationName、N 普通 vs UR 极稀有差异、reduce 动画停用、原 v10.7 的本地抽卡状态 / 刷新恢复 / 11 页 9 导航 / 音游种类筛选等全部通过。真实账号写云端仍未实测。结果见 `qa-report.json` 的 `v10_8_regression` / `v10_8_public_regression`。

## v10.7 音游种类 + 四万分之一抽卡（2026-12-27）

![v10.7 · 音游页只留玩法种类：九类筛选 + 50 张文字卡，推荐器/设备筛选已删除](screenshots/v10_7-rhythm-kinds.jpg)

![v10.7 · 07 窝内抽卡：四万分之一，黑白文字卡包的卡包页](screenshots/v10_7-gacha-pack.jpg)

![v10.7 · 撕开一张 N 卡：纸感文字卡、六维数值、NEW 与收藏按钮](screenshots/v10_7-gacha-reveal.jpg)

![v10.7 · 连开十包：十张文字卡与 NEW / 重复提示](screenshots/v10_7-gacha-ten.jpg)

- **音游页删掉推荐，只留下种类**：移除了整个「音游安利所」推荐器（设备 / 心情 / 经验 / 玩法四问、给我推荐按钮、推荐结果、`scoreGame` / `recommend` / `runRecommend` 和 `__QISH_RHYTHM__` 的 `recommend` / `results` / `filter` API），也移除了设备筛选。现在 06 音游窝只保留：**50 款音游书单 + 九种玩法种类筛选**（单组 10 个按钮：全部玩法 / 下落式 / 触屏点击 / 圆形旋转 / 多键街机 / 太鼓打击 / 单键节奏 / 剧情偶像 / 社区谱面 / 创意混合），以及履历与音游电台。页面里不再有「音游安利所 / 给我推荐 / 随便摇一款」文案。
- **新增 07 抽卡页（独立一页）**：导航从 8 项变 **9 项**（`… 06 音游 / 07 抽卡 / 08 留言 / 09 聊天`），整站 deck 从 10 页变 **11 页**（`01 / 11`）；留言、聊天章号顺延为 08、09。页面 `#gacha` 参考 [ani.linxy.dev](https://ani.linxy.dev/)「四万分之一」的开包玩法，但整个界面重做成本站的**黑白漫画 / 纸感文字卡**，不使用原站的浅紫渐变、3D 卡包、立绘、图标或音频。
- **四万分之一 · 窝内文字卡包**：
  - 卡池取自 ani.linxy.dev 公开的 `data/cards.json`（2026-12-27 读取：**41,899 个角色、2,728 部作品**），只保留角色 id、中文 / 日文名、性别、稀有度、作品编号与作品名 / 年份等文字字段；原站卡图一张都没有搬。卡面、六维数值（战力 / 智力 / 羁绊 / 人气 / 魅力 / 幸运，由卡 id 与稀有度确定性算出）、排版全为本站自制。
  - 概率沿用公开的基础包权重 **N 1000 / R 500 / SR 100 / SSR 10 / UR 1**（总 1611：约 62.07% / 31.04% / 6.21% / 0.62% / 0.06%），**第一次抽卡必出 N**，之后不加概率、不设保底；不耗任何资源，想开就开。
  - 交互：点卡包或「撕一包」→ 黑白卡包抖动 → 翻出完整文字卡（NEW / 重复、英文 / 日文名、作品、六维、已拥有次数、收藏）；支持「连开十包」一次看十张；图鉴按稀有度筛选 + 每档计数、48 张一页的「再看一些」；点小卡打开详情 dialog；收藏独立 tab；Esc / 点背景关闭详情。卡包、图鉴、收藏、统计全部存入 `localStorage["qish-gacha-v1"]`，刷新后继续。
  - 数据与进度：`gacha.js`（约 26KB）负责整个玩法，`assets/gacha/cards.json`（约 2.08MB）在第一次切到 07 页时才懒加载（首屏不下载）；重复卡只累计「重复」次数，不设经济 / 交易 / 账户同步；如需重新抽卡，在浏览器清掉 `qish-gacha-v1` 这一项即可。
- **状态与保留**：`site-version=qish-nest-v10.7`；音乐履历、音游电台、个人主页、桌宠、合并番剧标签、Live2D / 指针动效全部保留。新增说明见 NOTICES 的 v10.7 条目：角色与作品名来自公开卡池 / Bangumi，文字卡为本站排版，和 ani.linxy.dev 无隶属或背书关系。
- **回归**：`qa/qish_nest_v10_7_qa.py` 共 **81 项**，本地 **81 / 81**、公开 HTTPS **81 / 81**（合计 **162 / 162**）通过：06 页只保留种类（无推荐器 / 无随机 / 无设备筛选，`__QISH_RHYTHM__` 仅 `games / kindFilter / radio`）、九类筛选数量、首抽必 N、强制 UR 概率、重复 UR ×2、十连 10 张、图鉴 / 稀有度筛选、详情 / 收藏 / 刷新后 localStorage 恢复、移动端 390px 无横向溢出，以及 11 页 / 9 导航 / 桌宠 11 页常驻等全部通过。本轮仍没有使用真实账号写云端。结果见 `qa-report.json` 的 `v10_7_regression` / `v10_7_public_regression`。

## v10.6 音游库扩充版（2026-12-27）

![v10.6 · 音游安利所：四问推荐器（设备 / 心情 / 经验 / 玩法类型），随机按钮已去掉](screenshots/v10_6-rhythm-top.jpg)

![v10.6 · 50 款音游书单：设备筛选 + 九种玩法类型筛选，当前显示 50 / 50 款](screenshots/v10_6-rhythm-library.jpg)

- **音游库从 13 款扩到 50 款**：按 [616.sb](https://616.sb/) 的公开目录（2026-12-27 读取 `https://api.616.sb/api/public/apps`，共 43 个条目）逐项对照补齐，同时保留本站原有的 PC / 街机 / 主机向作品。
  - **616.sb 的 43 条里，41 个真实音游都覆盖**：新增 37 款，另外 Arcaea / DEEMO / Project SEKAI / osu! 与原有条目合并（**osu!lazer** 与 osu! 同一张卡）。新增包括 Aeclis、Anoawa、Asterhythm、BanG Dream! Girls Band Party!、BanG Dream! Our Notes、Beatmania IIDX Ultimate Mobile、Berry Melody、Bleap、ChainBeeT、Cytoid、Cytus、DanceRail3、D4DJ Groovy Mix、DEEMO II、Dynamix、ELLIA、Hexa Hysteria、hololive Dreams、jubeat、KALPA、Lanota、Liminality、Lyrica、Milthm、NOISZ STARLIVHT、osu!droid、OverRapid、Paradigm: Reboot、Phira、Pianista、polytone、Protocol:hyperspace Diver、RAVON、Rhythm Hive、Rizline、TAKUMI³、VOEZ。
  - **2 条不是音游，没有误收**：`Heaven Burns Red`（Key / WFS 的戏剧性 RPG）和 `Phigros: Glaciaxion World`（Phigros 第一章同人视觉小说）放进 `rhythm-data.js` 的 `excluded` 并注明原因；它们不在推荐卡中。
  - **本站原有、但不在 616 列表的 9 款**：Phigros、Muse Dash、Cytus II、Rotaeno、maimai DX、CHUNITHM、太鼓之达人、Rhythm Doctor、冰与火之舞。卡片入口统一为 https 的官网 / Google Play / Steam / GitHub / TapTap；2026-12-27 对 50 个链接逐个 HEAD 检查，**50 / 50 返回 200**。
- **九种玩法类型 + 筛选**：`kinds` 新字段（可多选归类）分为 `falling` 下落式（20）、`touch` 触屏点击（12）、`circular` 圆形旋转（5）、`keys` 多键街机（11）、`percussion` 太鼓打击（1）、`onekey` 单键节奏（2）、`story` 剧情偶像（18）、`community` 社区谱面（5）、`experiment` 创意混合（10）。每张卡新增「玩法 · …」小字；书单筛选现在是「设备 × 玩法类型」两组，可叠加（例如 PC + 社区谱面只剩 osu!），实时显示「当前显示 N / 50 款」。
- **安利所加了第四问「想玩哪种玩法？」**：默认「都行」，其余九种对应上面九类；推荐器按设备 / 心情 / 经验 / 玩法四个标签打分后取前三，**完全确定性**，同样答案始终得到同样结果。例：手机 + 放松一下 + 刚入坑 + 圆形旋转 → Rotaeno、Lanota、Hexa Hysteria；街机 + 社区谱面没有匹配时会诚实显示 0 款与换标签提示。
- **随机彻底移除**：删掉「随便摇一款」按钮、`runRandom` 函数与所有 `Math.random` 调用，`window.__QISH_RHYTHM__` 不再暴露任何随机入口；页面与 API 中也不再有「随便摇一款」文案。
- **没动的东西**：音游履历编辑器 / 公开到个人主页、音游电台的三首本地练习曲与 NEST RADIO 联动、音游页 06 的位置（8 项导航 / 10 页）、桌宠、个人主页、鼠标与 Live2D 等全部保留。新增/更新只在 `rhythm-data.js`、`rhythm.js`、`index.html` 的音游页与样式中。
- **回归**：`site-version=qish-nest-v10.6`；`qa/qish_nest_v10_6_qa.py` 共 **74 项**，本地 **74 / 74**、公开 HTTPS **74 / 74**（合计 **148 / 148**）通过：50 张卡 / 9 种玩法数量精确、双筛选交集、四问推荐 / 无匹配提示、随机入口不存在、13 款时代原有的广播 / 履历 / 个人主页 / 桌宠 / 10 页翻页等回归全部通过。履历与公开显示仍使用 mock/路由回放，未用真实账号写云端。结果见 `qa-report.json` 的 `v10_6_regression` / `v10_6_public_regression`。

## v10.5 音游窝版（2026-12-27）

![v10.5 · 06 音游窝：音游安利所三问推荐器 + 我的音游履历](screenshots/v10_5-rhythm-hub.jpg)

![v10.5 · 音游电台与全部安利卡。电台复用窝内收音机，只放站内原创示例器乐](screenshots/v10_5-rhythm-radio.jpg)

![v10.5 · 我的音游履历编辑器：添加 / 编辑 / 删除后才点「保存履历」，保存后公开显示在个人主页](screenshots/v10_5-rhythm-history.jpg)

- **新增 06 音游窝（独立一页）**：顶部导航由 7 项变 **8 项**（`01 首页 / 02 关于我 / 03 番剧 / 04 图片 / 05 漫画 / 06 音游 / 07 留言 / 08 聊天`），整站 deck 由 9 页变 **10 页**（`01 / 10`）；原留言、聊天页的章号顺延为 07、08。关于我的「游戏与音乐」也加了直达 06 的链接；轮播计数与 `#rhythm` 深链都生效。
- **音游安利所**：`rhythm-data.js` 里整理了 **13 款**音游（Phigros、Arcaea、Muse Dash、Cytus II、DEEMO、Rotaeno、初音未来：缤纷舞台、maimai DX、CHUNITHM、太鼓之达人、osu!、Rhythm Doctor、冰与火之舞），只放文字卡和官网链接，不搬运图片 / 音乐。推荐器问三件事：**在哪里打（手机 / PC / 街机 / 都能玩）· 今天想怎么玩（放松 / 推分 / 剧情听歌 / 找人一起）· 经验（刚入坑 / 会一点 / 老玩家）**，按设备匹配、心情和难度打分，输出 3 张带理由和官网入口的卡；「随便摇一款」从当前设备池随机抽一张。下方「全部安利」可按设备过滤（实测 PC 5 款、全部 13 款），每张卡有难度标签、价格提示与官方链接，本轮 HEAD 检查 13 个官网链接全部返回 HTTP 200。
- **我的音游履历（公开在个人主页）**：每一条由游戏名、状态（正在玩 / 想玩 / 已退坑）、段位或成绩、最爱曲目、一句短评组成，最多 **12 条**。登录后在 06 音游窝的履历卡里打开 `#rhythm-history-dialog`：草稿里可以添加、编辑、删除，点「保存履历」才一次性写入；未登录会打开现有登录框并提示「登录后才能保存音游履历」。保存复用 `qish_profile.bio` 的 `QISH_PROFILE_V2` envelope（`bio` + `cover` + `rhythm`），**旧纯文本简介与旧封面仍然兼容，不需要新表 / 新 SQL**；个人主页资料弹窗在「最近公开足迹」后渲染「音游履历 · RHYTHM LOG」，访客点头像即可看到。聊天 / 留言列表仍只取头像，打开主页时才拉完整公开资料。
- **音游电台**：06 页内新增 `#rhythm-radio-list` 三行（热身 / 换气 / 收尾），绑定 `window.__QISH_MUSIC__.tracks` 的三首窝内 AI 示例器乐（窗边的晚自习 / 翻页的午后 / 星屑与八音盒），点「在收音机里播放」或「从第一首开播」会展开右下角 NEST RADIO 并播放对应曲目；同曲继续播放不重启、不打断已加载音频。**电台不播放任何商业音游曲目**，说明里写清「想听游戏原曲请走安利所卡片的官网入口」，避免误导或版权搬运。
- **数据 / 可维护性**：游戏条目集中在 `rhythm-data.js`，改名称、标签、难度、`devices`、`moods`、链接即可更新，不用动推荐逻辑；`rhythm.js` 只负责渲染与交互，`app.js` 只新增了 `__QISH_MUSIC__.open / selectAndOpen`（同曲守卫）。游戏名、画面、音乐等属于各自公司 / 作者，价格、平台与运营状态以官方为准；这一页是私心安利，不是排行榜或广告。
- **回归**：`site-version=qish-nest-v10.5`；`qa/qish_nest_v10_5_qa.py` 共 **69 项**，本地 **69 / 69**、公开 HTTPS **69 / 69**（合计 **138 / 138**）：10 页顺序 / 8 项导航 / 01-10 计数、音游页 13 卡 / 3 结果 / 3 电台、三问推荐器与随机 / 设备过滤、真实本地音频播放与收音机展开、未登录履历登录引导、假登录 getter 的完整履历编辑 / 保存流程、路由回放的公开主页履历显示、手机 390px 单列无横向溢出，以及 v10.1–v10.4 的 9 页 / 合并标签 / 桌宠 / 个人主页 / 鼠标与 Live2D 修复全部保留通过。**本轮没有真实登录写入云端**：编辑器与公开显示使用页面内 mock / 路由回放，不创建账号、不写数据库。结果见 `qa-report.json` 的 `v10_5_regression` / `v10_5_public_regression`。

## v10.4 个人主页版（2026-12-27）

![v10.4 · 点击聊天 / 留言头像进入的个人主页：封面、头像、昵称、简介和最近的公开足迹](screenshots/v10_4-person-homepage.jpg)

![v10.4 · 我的资料弹窗：四个预设封面 + 上传自定义横图（960 × 320）](screenshots/v10_4-cover-editor.jpg)

- **新增个人主页（QQ 风格资料卡）**：`#person-dialog` 是一个独立资料页：顶部横幅封面、叠在封面上的圆头像、昵称、简介、身份 / 主页标签，以及「最近的公开足迹」（从已加载的聊天 + 留言取最近 3 条）。可从右上角账号菜单的 **我的个人主页** 打开自己主页，或直接点 **聊天 / 留言里发送者的头像** 查看对方；头像现在是真正的 `<button>`，带「查看 xx 的个人主页」标签与焦点框。查看别人的主页时若云端资料还在加载，先展示已缓存头像 / 名字，再补上简介与背景；自己的主页有「编辑我的主页」。
- **可以自定义主页背景**：我的资料弹窗新增封面选择：预设 **墨纹 / 白纸 / 网格 / 暮色** 四款，或上传图片（浏览器里居中裁成 **960 × 320**，WebP q0.72；超过 320KB 自动降到 720 × 240，最大 520KB），点「保存资料」后公开生效。背景和简介都存进现有 `qish_profile.bio` 的 `QISH_PROFILE_V2` JSON 包装里，**旧纯文本简介照常读取，不需要新表 / 新 SQL**；同样做了白名单校验，只接受预设名或 `data:image/*` 的位图，`javascript:` 之类不会进入样式。聊天列表只预取头像，打开主页时才按需拉简介 + 封面，避免聊天加载把所有人的背景一起拖下来。
- **桌宠再优化**：桌宠现在会随着鼠标位置轻微倾斜（最大约 3.6px / 3.2°，`prefers-reduced-motion` 下不倾斜）；30 秒没有交互会自己打盹换成 `sleep` 姿势并挂一枚 `z z Z`，鼠标移上去 / 聚焦 / 点击会醒来挥手并说「唔…我醒啦！」，之后再点继续四姿势轮换。倾斜使用 `requestAnimationFrame` + 指数缓动，追平后停下；打盹 / 醒来保留对白、键盘可操作；手机避让保持。
- **Live2D 身体再加大**：body 目标 `bx 4.4→5.8 / by 1.5→1.95 / bz −1.8→−2.45`，待机摆动幅 `1.15→1.55 / 0.38→0.55 / 2.35→3.15`，上限 `±8.4 / ±4.2 / ±7.4`；同样仍分三层缓动，眼、头、身体各自顺滑。实测身体 applied 约右上 `bx 4.77 / by 1.99`、左下 `bx −4.34 / by −2.27 / bz 5.17`。
- **回归**：`site-version=qish-nest-v10.4`；`qa/qish_nest_v10_4_qa.py` **50 项**：本地 **50 / 50**、公开 HTTPS **50 / 50**（合计 **100 / 100**）——个人主页 / 背景编解码 / 裁图 / 点击头像 / 聊天与留言两种入口 / 桌宠倾斜 / 打盹唤醒 / 身体加大等全部通过，v10.3 合并标签与桌宠、v10.2 鼠标、v10.1 的 19 项修复也保留。结果见 `qa-report.json` 的 `v10_4_regression` / `v10_4_public_regression`。

## v10.3 合并版（2026-12-27）

![v10.3 · 03 番剧窝：我的番剧架 / 新番时间表 两个标签页 + 左下角常驻桌宠](screenshots/v10_3-merged-shelf.jpg)

![v10.3 · 同一个 03 页面里的新番时间表标签](screenshots/v10_3-merged-schedule.jpg)

![v10.3 · 点一下桌宠：换一只抱猫姿势，冒出一句对白和爱心](screenshots/v10_3-desk-pet.jpg)

- **03 番剧 = 我的番剧架 + 新番时间表，合并成同一页**：导航从 8 项收为 7 项（`首页 / 关于我 / 番剧 / 图片 / 漫画 / 留言 / 聊天`），整站 deck 从 10 页变 **9 页**（`01 / 09`）。页内新增一个 `role=tablist` 的 **01 我的番剧架 / 02 新番时间表** 标签条；点标签只切换同一个 03 页里的面板并回到页顶，不再跳到另一页。默认仍是番剧架；**新番表第一次被点开时才懒加载数据**，之后保留已选星期。标签支持 `←` `→` `Home` `End`（WAI-ARIA tabs 语义），隐藏面板用 `hidden`；重编号后 gallery / manga / guestbook / chat 的页章变成 04 / 05 / 06 / 07。
- **身体动效再加强**：身体左右跟随目标 `bx` 从 `2.2` 提到 **4.4**，前后 `by` 从 `0.85` 提到 **1.5**，扭转 `bz` 从 `−0.9` 提到 **−1.8**，上限放宽到 `±6.4 / ±3.2 / ±5.8`；待机的 bodyWave 摆幅也从 `0.72 / 0.26 / 1.55` 提到 **1.15 / 0.38 / 2.35**。实测右上角 `bx≈3.31, by≈1.75`，左下角 `bx≈−3.17, by≈−1.50, bz≈4.12`（v10.2 约为 ±1.7 / ±1.1），头、眼、身体仍分开缓动；指针离开首页仍释放跟随。
- **左下角常驻桌宠「梓」**：新增 `desk-pet.js` 与 `assets/desk-pet/` 四张从你提供的角色设定图裁出、去白底的小人（`wave / cat / question / sleep`，透明 WebP，其中包含爱心、问号、摸鱼小表情）。它放在 `#main-content` 之外的 `position:fixed; left/bottom` 左下角（桌面 118px、手机 78–84px，移动端在收起收音机上方），所以**按方向键、点导航、滑屏翻页时它一直在**；只有打开照片 / 漫画 / 登录 / 资料弹窗（`body.modal-open`）时才淡出。点按 / 触屏 / Enter 都能互动：切换姿势、弹短对白、浮现爱心并轻微弹跳；`aria-live` 提示对白；`prefers-reduced-motion` 下保留点击换姿势与对白，但去掉呼吸 / 弹跳 / 爱心。桌宠图片全部来自用户给的参考图，不新增第三方外链（素材说明见 NOTICES）。
- **回归**：`qish-nest-v10.3`；`qa/qish_nest_v10_3_qa.py` 共 **39 项**：本地 **39 / 39**、公开 HTTPS **39 / 39**（合计 **78 / 78**）通过——9 页顺序、7 项导航、合并标签 / 懒加载 / 键盘切换、9 页桌宠常驻、换姿势 / 语音气泡 / 爱心 / 手机位置均通过；v10.2 的 Live2D、鼠标圈、v10.1 的 19 项修复也全部保留通过。结果见 `qa-report.json` 的 `v10_3_regression` / `v10_3_public_regression`。

## v10.2 动效版（2026-12-27）

![v10.2 · 鼠标墨点 / 拖尾圆环与点击扩散（截图停在点击瞬间）](screenshots/v10_2-pointer-fx.jpg)

- **梓的跟随更明显**：注视目标约翻倍（`gx: 0.19 → 0.42`、`gy: 0.15 → 0.32`），头部左右约 `3.8 → 7.4`、上下约 `2.2 → 4.8`，并给头部加入随指针的轻微歪头；身体也随左右 / 上下方向倾斜（`ParamBodyAngleX/Y/Z` 都有平滑目标）；指针归一化范围略收，让同样的移动产生更明显的反馈。实测右上角 `gx≈0.27 / gy≈0.32 / hx≈4.6 / hy≈4.7 / bx≈1.7`，左下角 `gx≈−0.40 / hx≈−7.2 / bx≈−2.1`，方向反转清楚。
- **新增鼠标墨点 + 拖尾圆环**（`cursor.js`）：白底黑描边的小墨点精准跟手，外围细圆环以时间常数约 45ms 的缓动跟随，形成漂亮的拖尾；悬停按钮 / 链接时圆环从 30px 放到 40px，按下缩到 22px，并掉下一枚 0.44 秒的点击扩散环；原生鼠标指针保留，效果层 `pointer-events:none`，z-index 在 Sakuga 画布之下，不挡任何点击。手机触屏与 `prefers-reduced-motion` 下完全不启用。
- **更丝滑的逻辑**：注视、头部、身体分别用不同速度的、基于帧间隔 `dt` 的指数缓动（`1 − exp(−dt·rate)`），翻页指针的 rAF 更新先合并再算一次；圆环只在移动时用 `requestAnimationFrame` 插值，追平后自动停止，不常驻空转；所有动画只改 `transform` / `opacity`，不触发布局；离开首页时释放 Live2D 的指针跟随，回到首页后自动恢复；`prefers-reduced-motion` 下全部回正到静止。
- **构建标记**：`site-version = qish-nest-v10.2`；本地 **28 / 28**、公开 HTTPS **28 / 28**（合计 **56 / 56**）通过——同一份回归里 v10.1 的 19 项与 v10.2 新增的 9 项动效断言全部通过。脚本 `qa/qish_nest_v10_2_qa.py`；逐项见 `qa-report.json` 的 `v10_2_motion_regression` / `v10_2_public_motion_regression`。

## v10.1 修复版（2026-12-27）

- **修复新番表全部显示 `WEB`**：Bangumi `/calendar` 的 `type` 只是条目类型（动画均为 2），不能代表 TV/WEB；v10.1 不再显示这列假的类型，只保留真实的首播日期。封面与条目链接统一转成 `https://`，旧缓存里的 `http://` 与旧 `type` 也不会再显示。
- **修复键盘操作**：漫画阅览器中 `Space` 现在会激活当前焦点按钮，不会再“翻到下一页”；方向键在进度条上只前进一页，不再因为事件冒泡重复翻页。`PageDown` / `PageUp` 会先滚动当前长页，滚到顶 / 底后才切换页面。
- **修复翻页与菜单**：移动菜单打开时按 `→` 不再翻页到菜单背后；点导航后菜单会正确关闭并把 `aria-expanded` 改回 `false`。调整窗口宽度不会再让导航高亮跳到「聊天」。
- **修复末两页地址栏**：`本回完` 使用 `#endcard`、页脚使用 `#footer`，切到这两页后刷新仍停留在原页，并自动获得页面焦点。
- **翻页箭头改成贴边的细页签**：不再盖住首屏标题 / 正文；1440–861px 实测零重叠。Bangumi 搜索翻页重绘后，键盘焦点会落在新的页数摘要上。
- **构建标记**：`site-version = qish-nest-v10.1`。v10.1 修复回归本地 **19 / 19**、公开 HTTPS **19 / 19**（合计 **38 / 38**）通过；测试脚本 `qa/qish_nest_v10_1_qa.py` 覆盖以上所有问题，结果写入 `qa-report.json` 的 `v10_1_fix_regression` 与 `v10_1_public_fix_regression`。

## v10 更新（上一版）：左右翻页 · 新番时间表 · 原画按钮

![v10 · 首页（左右箭头翻页、页码 01/10、CTA 换成原画按钮）](screenshots/v10-home-dark.jpg)

![v10 · 04 新番时间表（七天分页 + Bangumi 评分）](screenshots/v10-schedule-rows.jpg)

![v10 · 本回完（切到倒数第二页时炸出拟声词）](screenshots/v10-endcard.jpg)

- **整站改成横向翻页**：原来是一路往下滚，现在 `main` 的 10 个子元素各算一页，左右页签 / `←` `→` / `PageUp` `PageDown` / `Home` `End` / 鼠标左右拖 / 触屏滑动 / 触控板横向滚都能翻，页码在左页签下方附近写着 `01 / 10`。每页自己纵向滚，页面本身不再滚（`overflow: clip`）；v10.1 起 `PageDown` / `PageUp` 会先滚当前长页，到顶 / 底才翻页。`#hash` 深链照样能用（`/#chat` 直接落到聊天页），社交分享进来的链接不会失效。窗口窄于 861px 时页签隐藏，改用手势和导航翻；桌面箭头在 v10.1 改为贴边的细页签，不再压住正文。
- **新增 04 · 新番时间表**：七个圆角标签对应周一到周日，今天那一格带小圆点并默认选中；每行是序号、封面、中文名 + 日文原名、首播日期，右边一颗 Bangumi 评分 pill。v10.1 移除了假的 `TV / WEB` 类型列（日历接口不提供播放形态，`type` 恒为 2），只展示接口真实返回的首播日期。数据来自 Bangumi 公开的每日放送接口，**它只给"这周几播"和首播日，不给几点几分**，所以页面明确写"具体几点开播以官方公告为准"，没有编时间。抓到的结果存 `localStorage["qish-calendar-v1"]`，**6 小时**内直接用缓存，并且会先显示旧数据再悄悄刷新，不会白屏。抓失败有"重新抓一次"。
- **按钮换成"原画"**：首屏两个 CTA 从普通链接换成 `sakuga-vfx` 的 `<sakuga-button>`（MIT，`vendor/sakuga-vfx/`）。按下去先压扁再弹回，像一格被按了一下的原画；翻页时屏幕边缘会打速度线，翻到"本回完"那页会炸出一个带描边的拟声词。它的配色本来写死在组件里，这里把 `--sk-*` 变量全部重写成站内的黑 / 白 token，所以暗色主题下是白墨块黑字、亮色主题下是黑墨块白字，和全站一致；canvas 特效的线条在暗色主题下做 `invert(1)`，黑底变白线。开了"减少动态效果"的系统设置时这些特效直接不画。
- **导航与编号**：导航变成 8 项 `01 首页 / 02 关于我 / 03 番剧 / 04 新番表 / 05 图片 / 06 漫画 / 07 留言 / 08 聊天`；末两页是"本回完"和页脚，不占导航。`site-version` 升到 `qish-nest-v10`。
- **没动的东西**：账号、留言、聊天、相册、番剧架、漫画册、收音机、梓全部原样保留；v10 **不需要再跑任何 SQL**。

## 上一版（v9 更新）

- **资料能改了**：登录后点右上角昵称 →「我的资料」，可以改**昵称**、写 **80 字以内的简介**、点头像「换图」上传自己的头像。头像先在浏览器里居中裁成方图、缩到 **160 × 160**、压成 WebP（质量 0.82；超过 90 KB 再降到 128 px），然后存进 Supabase 的 `qish_profile`；昵称仍写回旧站的 `public_user_list`，所以和 QISH 小站里显示的是同一个名字。三项各自独立保存，某一项失败只提示那一项。
- **头像到处都认**：聊天、留言板、顶栏胶囊都读同一份头像；本机还会缓存一份（`localStorage["qish-profile-v1"]`），刷新时先出缓存再校正，不会闪一下字母占位。
- **新增 07 · 聊天室**：一句一条、最长 300 字，公开可见，自己的消息右下角有「撤回」；未登录能看不能发，点输入区直接弹登录框。默认 **8 秒轮询**（页面不可见时暂停），如果 Supabase 项目开了 Realtime 就自动切成「直接推送」。
- **右下角悬浮入口**：一颗墨块气泡，点开是和 07 区块同一份聊天记录的小窗，关掉时有未读数字徽标；在手机上它会挪到收音机上方，不互相遮挡。
- **聊天界面按 QQ 的会话窗来做（v9.1）**：标题栏 + 消息流 + 底部输入条的三段结构；别人左侧、自己右侧，圆角气泡带小尾巴，头像是圆图；每隔 5 分钟插一条时间分隔（`今天 17:05`），所以气泡上不再重复时间；自己的消息右边那颗头像就是「我」，鼠标移上去气泡左边冒出「撤回」，手机上常显；消息少的时候贴着输入框往上堆，跟 QQ 一样从底部开始。配色仍严格黑白灰，没有绿也没有蓝。
- **导航与版本**：导航新增 `07 聊天`（共 7 项），`site-version` 升到 `qish-nest-v9.1`。

> ⚠️ **v9 上线前还要再跑一次建表脚本**：`supabase/v9-profile-chat.sql`（Supabase 控制台 → SQL Editor → 整段粘贴 → Run）。它会建 `qish_profile` 与 `qish_chat` 两张表和对应策略；没跑之前头像 / 简介保存和聊天都会提示「云端表还没建」。

## 之前改了什么（v8 更新）

- **账号系统（与 QISH 小站同一个 Supabase 项目）**：右上角多了一颗账号胶囊，未登录显示「访」，登录后显示昵称首字与昵称。用的是旧站 `QISH.github.io` 的同一个项目 `gmrzngjwwqftkwatrqcd`、同一个 `auth.html` 注册流程、同一个 localStorage 键 `qish-auth-v1`——**在旧站注册过的邮箱，这里直接登录即可**，反之亦然。
- **云同步番剧架 + 阅读进度**：登录后自动 pull 云端 → 与本机数据合并 → 写回本机 → 刷新界面 → 再 push 合并结果。番剧按 `id` 合并（重复的取 `addedAt` 更大的那条），阅读进度按 `at` 取新。之后在本机继续收藏 / 翻页，会在 1400 ms 防抖后自动上传；资料弹窗里也有「上传本机 / 拉回云端」两个手动按钮。
- **新增 06 · 留言板**：登录后可发 500 字以内留言，公开可见；自己的留言右下角有「删」，别人的没有；未登录时输入框禁用并提示登录。「刷新留言」会重新拉一次。
- **SDK 本地化 + 懒加载**：`vendor/supabase.min.js`（`@supabase/supabase-js@2.45.0` UMD，108 KB）随站点发布，不引 CDN。**没有登录态时根本不初始化客户端**，首屏仍是 0 个外部请求；只有点「登录」或滚动到留言板时才联网。
- **导航与版本**：导航新增 `06 留言`，`site-version` 升到 `qish-nest-v8`。

> ⚠️ **上线前必须先跑一次建表脚本**：`supabase/account-setup.sql`。Supabase 控制台 → SQL Editor → 整段粘贴 → Run。没跑之前登录是正常的，但同步和留言都会提示「云端表还没建」。

## 之前改了什么（v7 更新）

- **梓变彩色了**：`#live-canvas` 的灰度滤镜换成 `saturate(1.16) contrast(1.02)`，Live2D 立绘按模型原本的颜色显示（紫灰头发、红领结、肤色）；舞台外框、对白气泡、贴纸仍然是黑白印刷风。
- **背景墙重拼**：素材仍是你给的 36 页 ZIP，但重新切了一版——按页面留白切出 **84 块分镜**（每页最多三块，含整页大格），挑出 **78 块**装进 **7 行（每行 10–12 块）× 2 份 = 156 个节点**，速度（86–137 秒）、方向、水平偏移和每行上下微移都重新排过，版本号 `qish-manga-wall-v3`；墙图总大小从 4.1 MB 降到 2.75 MB。
- **新增 05 · 漫画册**：把同一本漫画的 36 页做成可翻阅的书架（`assets/manga/page-01…36.webp`，原 800px 宽、WebP q74，共 7.3 MB，懒加载）。点任意一页进全屏阅览：`←/→` 或点左右两侧翻页、`Home/End` 跳首尾、`Esc` 退出、手机上左右滑动，顶部有页码与「适应宽度 / 整页显示」切换，底部细进度条可点跳页，旁边预加载前后各页。
- **新增窝内收音机**：右下角黑白墨块播放器，默认收成一颗小胶囊（唱片 + 曲名 + 播放 + 展开），展开后是完整控制台：播放 / 暂停、上一首 / 下一首、可拖动进度、音量、列表循环 / 单曲循环 / 随机、歌单面板。音量、模式、当前曲目、展开状态都记在 `localStorage["qish-music-v1…"]`；不自动播放，遵循浏览器策略；文件缺失会提示并跳下一首。移动端胶囊挪到左下角，不挡看板娘。
- **导航与文案**：导航新增 `05 漫画`，页脚「去逛逛」同步；跑马灯改成「NEW: 漫画册开张 · 窝内收音机上线」；`site-version` 升到 `qish-nest-v7`。

## 更早改了什么（v6 更新）

- **番剧封面和相册恢复原色**：Bangumi 封面、缩略图与灯箱大图不再使用 `grayscale` 滤镜，直接按原图颜色显示。黑白的只是站点外框、漫画墙与梓的 Live2D 画布。
- **Bangumi 式多条件搜索**：关键词可留空，按**类型**（TV / 剧场版 / OVA / OAD / WEB / 动态漫画）、**年份**（2010–今年，更早也有单独选项）、**最低评分**（6.0–9.0+）、**排序**（相关度 / 热度 / 排名 / 评分）和 **标签**（最多 8 个，逗号分隔）找番；不再只是按名字搜。
- **真实分页与总页数**：每次显示 12 部，同时显示「第 x / 共 y 页 · 每页 12 部」；提供首页、上一页、页码、下一页、末页与「跳到第 N 页」。移除旧版「再翻一批」和 60 条上限，翻页直接使用 Bangumi 返回的 `total` 计算页数。

以下是黑白版保留的设定：

- **背景改用 ZIP 里的素材拼**（v7 已重切，见下一节）：来源是 `A:\qq\5821948a5f6b9a4f93e6c575.zip` 的 36 张黑白漫画页，旧版切 48 块 × 6 行；现在是 84 块切出、78 块上墙 × 7 行 = 156 个节点的流动墙，旧的 8 个原创矢量分镜早已彻底移除。
- **站点外壳变成黑白**：导航、标题高光、按钮、标签、资料卡边框、番剧卡片和相册控件的界面颜色只保留黑、白、灰阶——不再有粉、蓝、黄、薄荷绿或紫色；卡片与控件的圆角改成方角分镜 / 印刷墨块几何，并加入网点纸（screentone）底纹。
- **媒体保留原色**：漫画墙是黑白原页拼贴；**v7 起梓的 Live2D 画布也按贴图原色显示**；Bangumi 封面与相册缩略图 / 大图按原色显示。用户上传的照片仍按原样保存在 IndexedDB，未改色、未上传。
- **保留**：QISHの窝 名字与首屏、关于我、03 番剧架（Bangumi 搜索 / 本机收藏）、04 图片分区、纯黑 / 纯白主题切换、梓的 Live2D 看板娘、无日志的四段结构。

## 漫画墙：从 ZIP 到 156 个流动分镜

1. **素材**：`A:\qq\5821948a5f6b9a4f93e6c575.zip` 内含 36 张 JPG（约 800 × 1160，`L` 灰度模式）。这些是用户提供的漫画页，原图不直接上传到站点。
2. **切分（v7 重切）**：`tools/build_manga_assets.py` 读取 ZIP，逐行统计墨迹比例，把整行留白（墨迹 < 2.5% 的连续白带）视为分镜之间的横向间隙；每页最多取 3 块（含量高够大的整页大格），36 页共切出 **84 个分镜块**，挑出 **78 块**上墙。
3. **输出**：裁剪结果统一转成宽 **560px** 的灰度 WebP（`wall-01.webp` … `wall-84.webp`，共约 2.75 MB），放入 `assets/manga-wall/`；同时生成 `wall-data.js`（`version = qish-manga-wall-v3`），含每行分块、方向、时长与水平 / 垂直偏移。
4. **拼排**：`app.js` 的 `buildMangaWall()` 只读取 `window.QISH_MANGA_WALL`。按 `sizes = [12, 11, 11, 12, 10, 11, 11]` 取块，复制成两份等宽 `.wall-group` 放进 `.wall-track`；轨道从 `translate3d(0,0,0)` 到 `translate3d(-50%,0,0)` 无缝循环，7 行交替反向，周期 121 / 93 / 137 / 86 / 129 / 101 / 112 秒；每行带 `--wall-nudge` 上下微移和水平偏移，整体 `-1.2°` 倾斜。
5. **总数**：**7 行 × 78 块 × 2 份 = 156 个图片面板**，仅请求 **78 个去重后的本站资源**；没有外链图片、没有额外字体，初次加载即可看到墙。
6. **主题适配**：白色主题用漫画原作的白纸黑墨，`opacity: 0.22`；黑色主题用 `invert(1)` 变成黑底白墨，`opacity: 0.185`。墙层仍是 `z-index:1`：在每个区块的纯色底之上、正文内容 `z-index:2` 之下；卡片 / 面板有自己的纸色，会盖住墙。`prefers-reduced-motion` 下 7 条轨道全部停止移动。

> 墙内漫画页的著作权属于原权利人；此次仅按照用户提供的素材用于该个人站点的背景拼贴，详见 [NOTICES.md](NOTICES.md)。站点代码不声称拥有这些漫画素材。

## 黑白漫画外壳 UI（媒体保留原色）

- **颜色**：`styles.css` 中 80 余个界面色值、`index.html` 内联 SVG 色值全部转成精确中性的灰阶（所有 RGB 三通道相等）；`--t-accent / --t-pink / --t-yellow / --t-kicker-bg` 等在 v5 末段统一改为黑、白、灰。只有墨色 `#141414`、纸张 `#f4f4f4`、`#efefef`、`#ffffff`、以及各级灰；**没有任何彩色强调色**。内联 favicon 也改为灰白底、黑描边、白星。
- **形状**：卡片 / 面板多为 3–4px 方角（原先是 20px+ 大圆角），按钮、导航、主题开关、标签变为印刷墨块式的小圆角方形。主按钮反相：白纸主题为黑底白字，黑墨主题为白底黑字；搜索台（固定浅灰纸面）里的搜索按钮始终是黑底白字。
- **网点纸**：`.bgm-search-block`、`.profile-card` 与深色空状态使用细密的 `radial-gradient` screentone 圆点；漫画墙本身带原页的灰度网点。`.mascot-stage` 的蓝天 / 黄色圆、气泡粉色等已全部灰阶化，保留放射线、网点与漫画对白气泡。
- **图片（v6 修正）**：`#live-canvas { filter: grayscale(1) contrast(1.06) }` 与漫画墙的 `filter: grayscale(1) contrast(1.1) invert(0|1)` + 透明度保留；**`.anime-poster img`、`.photo-open img`、`#photo-dialog-img` 在 v6 中明确恢复 `filter: none`**，封面与相册原图颜色不再被转灰。其它内容（SVG 图标 / 文字 / 边框）是中性灰或 `currentColor`。
- **基底**：纯黑 `#000000` / 纯白 `#ffffff` 的主题切换保留；`body / #home / #about / #bangumi / #gallery / .endcard / .site-footer` 自身背景仍严格为纯色，漫画墙是独立叠加层。
- **对比度**：9 组关键正文在纯底上的最低对比度为 **12.29:1（黑）/ 9.74:1（白）**；把墙图的“最坏情况满墨”按各自 opacity 叠到底色上，最低仍为 **7.82:1（黑）/ 5.76:1（白）**。辅助文字带有主题底色光晕。
- **自动化核查**：本地 QA 遍历全部样式表 `cssText`，没有任何非中性 RGB / hex；检查梓画布仍为灰度，而 Bangumi 封面、相册缩略图 / 大图的计算 `filter` 为 `none`（已恢复原色）。

## 页面结构（v4 信息架构 + v7 漫画册 + v8 留言板 + v9.1 聊天室 + v10 横向翻页）

| 区块 | 内容 | 预览 |
| --- | --- | --- |
| **01 首页 · QISHの窝!** | `VOL. 02 / 2026 · 冬号 / PERSONAL ANIME NEST`，单行 `QISHの窝!` 漫画刊头，「你好，我是 QISH。这里是我的二次元小窝。」；CTA「去番剧架翻翻」/「先认识我一下」；右侧梓的黑白 Live2D 舞台。 | [黑](screenshots/hero-dark.jpg) · [白](screenshots/hero-light.jpg) · [平板](screenshots/tablet-hero-dark.jpg) |
| **02 关于我 · ABOUT ME** | QISH 作者档案卡（Q 标志、`ovo`、资料行、GitHub / bilibili / QISH 小站）与三章：动画与漫画、游戏与音乐、代码与折腾。档案卡现在是灰白网点纸卡。 | [黑](screenshots/about-dark.jpg) · [白](screenshots/about-light.jpg) |
| **03 番剧架 · BANGUMI SHELF** | 本机收藏架（`00` 起；空状态是写着「空」的黑白漫画电视）+ Bangumi 多条件搜索台：关键词可留空，类型 / 年份 / 最低评分 / 排序 / 标签筛选；每页 12 部，显示「第 x / 共 y 页」，有页码、首页 / 末页与跳页。**番剧封面已恢复原色**。 | [空状态](screenshots/bangumi-empty-light.jpg) · [搜索](screenshots/bangumi-search-light.jpg) · [收藏 · 白](screenshots/bangumi-shelf-light.jpg) · [收藏 · 黑](screenshots/bangumi-shelf-dark.jpg) |
| **04 新番时间表 · AIRING NOW** | 周一到周日七个标签（今天带圆点、默认选中），每行：序号 / 封面 / 中文名 + 日文原名 / `TV` `WEB` / 首播日 / Bangumi 评分；数据来自 Bangumi 每日放送接口，缓存 6 小时，先出缓存再静默刷新，失败可重抓。只写「周几播」，不编放送时刻。 | [桌面 · 黑](screenshots/v10-schedule-rows.jpg) · [手机](screenshots/v10-mobile-schedule.jpg) |
| **05 图片分区 · SNAPSHOTS** | 本地相册功能完整保留：多选 / 拖拽导入、缩略图、大图灯箱、方向键循环、删除、清空、IndexedDB 持久化；**照片按原色显示**（v6 已去掉相册的灰度滤镜）。 | [空状态](screenshots/gallery-empty-light.jpg) · [白](screenshots/gallery-light.jpg) · [黑](screenshots/gallery-dark.jpg) · [大图](screenshots/photo-lightbox.jpg) |
| **06 漫画册 · MANGA READER** | 36 页书架（懒加载缩略图）+ 全屏阅览器：方向键 / 点击 / 滑动翻页、`Home` / `End`、`Esc` 退出、适应宽度切换、进度条跳页、前后页预加载。页面就是背景墙的素材来源。 | v7 新增，见 `screenshots/` 与本地运行 |
| **07 留言板 · GUESTBOOK** | 登录后可发 500 字留言（公开可见、只存昵称不存邮箱），自己的留言可删；带「刷新留言」、条数统计和当前身份提示。**v9 起留言头像是资料里那张图**。登录 / 注册与「我的资料 / 云端同步」用原生 `<dialog>` 弹出，黑白墨块按钮，与全站风格一致。 | v8 新增，见本地运行 |
| **08 聊天室 · CHAT ROOM** | 「茶室的门，一直开着。」一句一条、最多 300 字，公开可见，自己的可以撤回；显示条数、当前身份与「直接推送 / 轮询中」状态，可手动刷新。右下角还有一颗悬浮气泡，打开同一个聊天室的小窗。 | [区块 · 黑](screenshots/v9-chat-dark.jpg) · [区块 · 白](screenshots/v9-chat-light.jpg) · [悬浮窗](screenshots/v9-dock-dark.jpg) · [资料](screenshots/v9-profile-dark.jpg) · [手机](screenshots/v9-mobile-chat.jpg) |
| **本回完 · 页尾** | 第 9 页是「窝里见。」结束卡（切到这一页会炸出一个拟声词），第 10 页是页脚：四项导航、社交链接、关于本站、web badges。两页都透出背后的漫画墙，加了一层墨 / 纸罩保证字看得清。 | [页尾](screenshots/v10-footer.jpg) |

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
- 网络：初始加载 **0 个外部请求**；只有用户搜索或展示已收藏条目时才访问 Bangumi API / 封面域（`api.bgm.tv`、`lain.bgm.tv`）；字体、模型、漫画墙与界面全部本地。**v8 起**登录后本机收藏与阅读进度会同步到自己的 Supabase 账号（见下文「账号、云同步与留言板」），不登录时数据仍只在这台浏览器里。

## 梓、主题与相册（保留）

- **梓**：`model/SingleEye.moc3` 928 × 2804、13 个画元；只写右眼 `ParamEyeROpen` / `ParamEyeBallX/Y` / `ParamEyeBallRX/RY`，无任何左眼写入；眨眼只在 `[0,1]` 两帧之间，待机由 `beforeModelUpdate` 驱动身体重心 Z 约 ±1.55°、呼吸 0.46–0.75。看板娘仍在首页轻量出现，没有额外角色档案。**v7 起画布按模型原色显示**（`filter: saturate(1.16) contrast(1.02)`），模型与贴图文件未改。
- **主题**：`localStorage["qish-blog-theme"]`（键名沿用），`<head>` 内联脚本首屏前恢复；白色主题 / 黑色主题分别切换 `data-theme`、`theme-color`、按钮 `aria-pressed`，墙图同步在正相（黑墨白纸）与反相（白墨黑纸）之间切换。
- **相册**：IndexedDB `qish-after-school-gallery` / `photos`（库名沿用，上一版照片可继续显示）；Blob 原图本地保存、不上传；原图彩色数据不被改写，**v6 起缩略图与灯箱大图恢复原色显示**（移除了相册的 grayscale 滤镜）。支持 JPG / PNG / WebP / GIF / AVIF / BMP，单张 ≤ 20 MB、最多 60 张；空状态、拖拽、删除、清空、单图模式、焦点归还与移动端两列布局均保留。
- **减弱动效**：7 条墙轨 `animation:none`、跑马灯 / 梓待机 / 光标跟随 / 唱片旋转停用，内容全部直接显示；手动主题 / 搜索 / 收藏 / 相册 / 翻页 / 播放按钮仍可用。

## 内容来源与可编辑位置

- QISH 资料来自用户提供的 `QISH.github.io-main` 旧站与公开 GitHub 资料：网名 **QISH**、口头禅 **ovo**、喜欢动画 / 漫画 / 游戏 / 音乐，以及旧站已有的追番表、Rhythm 4K、聊天室、合成大千世与 QISH 小站项目页链接。没有编造真实姓名、生日、学校、职业、住址、私人邮箱或具体最爱番名；未使用旧站示例邮箱 `qish@example.com` 或蓝发旧头像。
- 链接：GitHub <https://github.com/elibertoandres49-oss/QISH.github.io>、bilibili <https://space.bilibili.com/594604605>、QISH 小站项目页 <https://elibertoandres49-oss.github.io/QISH.github.io/projects.html>。站内无日志板块。
- **换漫画墙 / 换漫画册素材**：替换 `A:\qq\5821948a5f6b9a4f93e6c575.zip` 后运行 `python tools\build_manga_assets.py`。脚本读 `ZIP_PATH` 常量，一次性重写 `assets/manga-wall/wall-*.webp` + `wall-data.js`（墙）与 `assets/manga/page-*.webp` + `manga-data.js`（漫画册）。翻阅顺序由脚本里的 `ORDER` 数组决定（1 起、对应按文件名排序后的第几页），页数变了只要改 `ORDER` 即可；`PRINTED` 只是记录扫描件上印的页码。
- **换歌 / 加歌**：音频丢进 `assets/music/`（`.m4a / .mp3 / .ogg / .wav / .aac`），在 `assets/music/playlist.js` 的 `tracks` 里加一行 `{ title, artist, src }`。路径必须写成 `./assets/music/文件名`，`app.js` 的 `MUSIC_SRC_RE` 只接受本站路径。当前三首是 AI 生成的示例纯器乐，随时可换。
- **改配色 / 圆角 / 网点**：`styles.css` 末段的 `v5` 区块集中管理单色 token、灰度滤镜、方角几何和网点纸；更末尾的 `v6` 区块是 Bangumi 多条件搜索 / 分页 UI 与「媒体恢复原色」的覆盖规则（`.anime-poster img`、`.photo-open img`、`#photo-dialog-img` 均为 `filter:none`）。`index.html` 无彩色内联样式（favicon 也已灰阶化）。若以后想改回灰度媒体，只需把 v6 那三条 `filter: none` 改回 `grayscale(1)`，不涉及 IndexedDB 原图。
- **改文案 / 名称**：`index.html` 的 `.brand-copy`、`#hero-title`、`.hero-lead`、`.hero-desc`、`#bangumi-title`、`.about-body`、`.guestbook` 的标题与提示、页脚；Bangumi 行为常量在 `app.js`：`BGM_SEARCH_LIMIT`、`BGM_MAX_SHELF`、`BGM_SHELF_KEY`；账号 / 同步 / 留言的常量在 `account.js`：`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`STATE_TABLE`、`GUEST_TABLE`、`MAX_MESSAGES`、`MAX_CONTENT`。

## 目录结构

```text
qish-nest/
├─ index.html                 单页结构与内联 SVG（黑白外壳；v7 漫画册与收音机；v8 账号胶囊、留言板；v9 聊天室与悬浮窗、资料弹窗头像 / 简介）
├─ styles.css                 黑白主题、单色 UI、网点 / 方角 / 响应式；v7 / v8 / v9 区块在文件末尾
├─ app.js                     漫画墙、Bangumi 番剧架、相册、Live2D；v7 漫画阅览与收音机；v8 阅读进度钩子；v9 聊天区块挂载；v10.2 梓跟随幅度 / 缓动
├─ account.js                 v8 账号、云同步、留言板；v9 资料 / 头像、聊天室与悬浮窗（暴露 window.__QISH_ACCOUNT__）
├─ pager.js                   v10 横向 10 页 deck、键盘 / 滑动 / hash 与 v10.1 导航菜单修复
├─ cursor.js                  v10.2 鼠标墨点、拖尾圆环、悬停放大与点击扩散环
├─ desk-pet.js                v10.3 常驻左下角桌宠：四姿势切换、对白、弹跳与爱心
├─ rhythm-data.js             v10.6 50 款音游的安利数据（设备 / 难度 / 心情 / 九类玩法 / 官网）与电台元数据
├─ rhythm.js                  v10.7 只看种类的音游书单、履历编辑器、音游电台（推荐器已移除）
├─ gacha.js                   v10.9 四万分之一：库存 / 点击拖动封口 / 下一包 / 全开 / 十连 / 2 分钟补给 / 图鉴 / 收藏
├─ supabase/
│  ├─ account-setup.sql       建 qish_user_state / qish_guestbook 与 RLS 策略（v8 上线前跑一次）
│  └─ v9-profile-chat.sql     建 qish_profile / qish_chat 与 RLS 策略，可选开 Realtime（v9 上线前再跑一次）
├─ tools/
│  └─ build_manga_assets.py   ZIP → 墙分镜 + 漫画册页面 + 两份 data.js
├─ serve_site.py · start_site.bat · .nojekyll
├─ README.md · QA_REPORT.md · NOTICES.md · qa-report.json
├─ assets/
│  ├─ og-cover.jpg            1200 × 750 黑白 OG 封面
│  ├─ manga-wall/
│  │  ├─ wall-01.webp … wall-84.webp   84 个黑白分镜（560px 宽，v3 重切）
│  │  └─ wall-data.js         78 块排进 7 行 × 2 份 = 156 个节点
│  ├─ manga/
│  │  ├─ page-01.webp … page-36.webp   漫画册 36 页（原 800px 宽，Q74）
│  │  └─ manga-data.js        window.QISH_MANGA（标题 / 话数 / 页序）
│  ├─ gacha/                   cards.json：41,899 个角色的文字卡池（名字 / 作品 / 稀有度）；立绘实时取自 ani-img 图床，不打包
│  ├─ desk-pet/                 wave / cat / question / sleep 四张透明桌宠 WebP（从用户角色设定图裁切）
│  └─ music/
│     ├─ track-01.m4a … track-03.m4a   示例纯器乐（可替换）
│     └─ playlist.js          window.QISH_MUSIC（歌单）
├─ screenshots/               预览 JPG（黑白外壳 / 墙 / 梓 / 番剧 / 相册）
├─ model/                     SingleEye 模型、纹理与动作（沿用，未改）
└─ vendor/                    Cubism Core / PixiJS / pixi-live2d-display（沿用）＋ v8 的 supabase.min.js
```

## 漫画册与收音机（v7）

- **漫画册**：`window.QISH_MANGA.pages` 是按阅读顺序排好的 36 条 `{src, printed}`；`app.js` 只接受 `./assets/manga/page-NN.webp` 这一种路径，渲染成 `.manga-card`，点击后用原生 `<dialog>` 打开 `#manga-dialog`。阅读器一次只加载当前页，并在后台预取前后各两页；`←/→`、`PageUp/PageDown`、`Home/End`、`Esc`、点击左右 32% 区域、手机左右滑动都能翻页；顶部「适应宽度 / 整页显示」在有跨页大图和细小对白时切换；底部进度条可点任意位置跳页。打开阅读器时 `body.modal-open` 会顺手把收音机淡出，避免叠在画面上。
- **收音机**：`window.QISH_MUSIC.tracks` 提供歌单，`app.js` 只接受 `./assets/music/*.m4a|mp3|ogg|wav|aac`。默认收成胶囊（唱片 + 曲名 + 播放 + 展开），点曲名或展开键变成完整控制台；歌单面板里可切歌、调音量、切循环 / 单曲 / 随机。音量、模式、当前曲目存在 `localStorage["qish-music-v1"]`，展开状态存在 `qish-music-v1-view`；`preload="none"`，不点播放不下载音频，也不会自动播放。文件缺失时提示一次并跳到下一首，连续失败到曲目数就停下。支持 `navigator.mediaSession`（锁屏 / 系统媒体键显示曲名）。

## 账号、云同步与留言板（v8）

这是全站唯一会联网写数据的功能，也是唯一一处「本机之外还有副本」的地方；相册照片仍然只存在本机、永不上传。

**同一个账号体系**

- 项目：`https://gmrzngjwwqftkwatrqcd.supabase.co`（用户旧站 QISH 小站的 Supabase 项目，anon key 已写进 `account.js`，可公开）。
- 登录方式：邮箱 + 密码（`signInWithPassword`）；注册用 `signUp({ email, password, options: { data: { nickname } } })`，成功后把昵称 `upsert` 进 `public_user_list`（`user_id, nickname`）——和旧站 `auth.html` 的做法一致。
- 会话：同一个 origin（`elibertoandres49-oss.github.io`）+ 同一个 storage key `qish-auth-v1`，所以两个站点的登录状态天然互通。

**三张表**

| 表 | 用途 | 策略（见 `supabase/account-setup.sql`） |
| --- | --- | --- |
| `public_user_list` | 公开昵称（旧站已有，未改动） | 沿用旧站规则 |
| `public.qish_user_state` | `user_id` + `bangumi jsonb` + `manga jsonb` + `updated_at` | 开启 RLS，三条 `own` 策略：只能 select / insert / update 自己那一行 |
| `public.qish_guestbook` | `id` + `user_id` + `nickname` + `content` + `created_at` | 开启 RLS：所有人可读，登录后可 insert（只能写自己的 `user_id`），只能 delete 自己的 |

**同步规则（`account.js`）**

1. 登录成功后 `pull`：读 `qish_user_state` 里自己那一行。
2. 合并：番剧按 `id` 去重，重复的保留 `addedAt` 更大的；阅读进度取 `at` 更新的那一份。
3. 写回本机 `localStorage`，然后直接调 `window.__QISH_BANGUMI__.reloadShelf()` 和 `window.__QISH_MANGA_READER__.setResume(i)` 让界面立刻变。
4. 再 `push` 一次合并结果，保证两端一致。
5. 之后本机每次改番剧架 / 翻页，都通过包一层的 `Storage.prototype.setItem` 捕获写入，1400 ms 防抖后上传——`app.js` 的业务代码没有为同步改过一行。

**能改的地方**

- 换项目：改 `account.js` 顶部的 `SUPABASE_URL` 与 `SUPABASE_ANON_KEY`，再把 `supabase/account-setup.sql` 在新项目里跑一遍。
- 换表名：改 `account.js` 的 `STATE_TABLE` / `GUEST_TABLE`，同步改 SQL 文件里的表名与策略名。
- 改留言长度：`MAX_CONTENT`（默认 500），`index.html` 里 `#gb-input` 的 `maxlength` 要一起改。
- 改拉取条数：`MAX_MESSAGES`（默认 50）。

**隐私边界**：云端只存番剧条的 id / 标题 / 封面链接 / 年份 / 话数与漫画页码，**不存照片、不存密码、不显示邮箱**；留言只公开昵称与内容。Supabase 的邮箱与密码本身由 Supabase Auth 管理，本站在浏览器里不落地明文。

## 资料、头像与聊天室（v9）

**两张新表**（`supabase/v9-profile-chat.sql`，需手动跑一次）

| 表 | 字段 | 策略 |
| --- | --- | --- |
| `public.qish_profile` | `user_id` pk、`bio`（≤ 80 字）、`avatar`（WebP data URL）、`updated_at` | 所有人可 select；insert / update 仅自己那一行 |
| `public.qish_chat` | `id` identity、`user_id`、`nickname`（1–24）、`content`（1–300）、`created_at` + 索引 | 所有人可读；登录后可 insert（只能写自己的 `user_id`）；只能 delete 自己的 |

昵称没有在 `qish_profile` 里重复存一份：它仍然写在旧站的 `public_user_list`，这样 QISH 小站和这里是同一个名字。脚本最后有一句可选的 `alter publication supabase_realtime add table public.qish_chat`，包在 `do $$ … exception … $$` 里，项目没开 Realtime 也不会报错——失败就退回轮询。

**头像怎么处理**

1. 点「换图」选一张图（`accept="image/*"`），`shrinkImage()` 用 canvas 居中裁成正方形 → 缩到 160 × 160 → `toDataURL("image/webp", 0.82)`；浏览器不支持 WebP 就退 jpeg，字符数超过 90 KB 再降到 128 px / 0.78。
2. 结果先放在 `app.pendingAvatar`，只有点「保存资料」才写云端——所以选错了只要不保存就行。
3. 保存是**三段独立容错**：昵称 upsert 到 `public_user_list`、`bio` / `avatar` upsert 到 `qish_profile`，失败的那一项单独拼一句中文提示，不会因为一处失败把整次保存回滚。
4. 读的时候并行拉昵称与 `qish_profile`；聊天 / 留言列表用一次 `.in("user_id", ids)` 批量取他人资料。本机缓存（`qish-profile-v1`）保证刷新时头像先出来。

**聊天室怎么跑**

- 数据只拉最近 `MAX_CHAT = 60` 条，按 `created_at` 升序显示；发送成功后本地插入并清空输入框。
- 渲染时算每两条的时间差，超过 5 分钟就插一条 `.chat-time` 分隔（`今天 HH:MM`，跨天带日期）；气泡本身只在 `title` 里留时间，鼠标悬停能看到。
- 实时性：默认 `setInterval` **8 秒**拉一次新数据，`document.hidden` 时跳过；初始化客户端时会尝试 `sb.channel(...).on("postgres_changes"…)`，订阅成功就把状态牌切成「直接推送」并停掉轮询。
- 同一个 `app.chat` 同时喂给区块 `#chat-list` 和悬浮窗 `#chat-dock-list`，撤回、未读、条数统计都共用一套逻辑；悬浮窗关闭时新消息累加 `chatUnread`，气泡上出现数字徽标，打开就清零。
- 登录态才有输入框；未登录时整块输入区可点，直接弹登录框。Enter 发送、Shift+Enter 换行，输入法 composing 时不误发。

**能改的地方**

- 拉取条数 / 轮询间隔 / 字数上限：`account.js` 的 `MAX_CHAT`、`CHAT_POLL`、`MAX_CHAT_CONTENT`、`MAX_BIO`、`AVATAR_SIZE`；`index.html` 里 `#chat-input` 与 `#profile-bio` 的 `maxlength` 要一起改。
- 关掉悬浮入口：删 `index.html` 的 `<aside class="chat-dock" id="chat-dock">` 整块即可，区块里的聊天不受影响（`account.js` 对缺失节点全部做了空值判断）。

**隐私边界（v9 补充）**：头像与聊天内容同样存在用户自己的 Supabase 项目里，**公开可见**；聊天只存昵称、头像和正文，不存邮箱。相册照片依旧只在本机 IndexedDB，永不上传。

## 验证摘要

**v10.1 修复回归（2026-12-27，本机 Microsoft Edge / Playwright，1440 × 900 + 390 × 844）**：`site-version=qish-nest-v10.1`，**本地 19 / 19、公开 HTTPS 19 / 19 项通过**（合计 **38 / 38**）——新番表不再出现假 `WEB` 标签、封面 / 链接均为 https；旧 v10 日历缓存也能正确迁移显示；漫画阅读器 `Space` 关闭按钮 / 方向键不重复翻页；`PageDown` 先滚内页再翻页；resize 后导航高亮不跳「聊天」；手机菜单打开时按 → 不翻页、点导航后 `aria-expanded=false`；末两页 `#endcard` / `#footer` 刷新保持；搜索翻页后焦点落在 `bgm-page-summary`；翻页页签在 1440 / 1024 / 940 / 861px 与标题 / 导语零重叠。逐项数据见 `qa-report.json` 的 `v10_1_fix_regression`（本地）与 `v10_1_public_fix_regression`（线上）。脚本为 `qa/qish_nest_v10_1_qa.py`。首屏模型 / vendor 约 6.7MB 的体积优化这一轮未动（需要另行取舍 Live2D 加载策略）。

**v10（2026-12-27，本机 Microsoft Edge / Playwright，1440 × 900 + 390 × 844）**：`site-version=qish-nest-v10`，**34 / 34 项自动断言通过**（修复前记录）（`failed = []`）。要点：10 页顺序 `home / about / bangumi / schedule / gallery / manga / guestbook / chat / endcard / site-footer`，每页高度都等于视口 900，`html` / `body` 计算值 `clip`（彻底禁止整页滚动）；导航 8 项编号连续；首页左箭头 `aria-disabled=true`、页码 `01/10`；逐页翻完后页码 `01/10 → 10/10` 与导航高亮同步，末两页不高亮任何导航项；方向键、鼠标左右拖、`#chat` 深链都能正确落页（hash 同步）；新番表七 tab 条数 `14 / 10 / 12 / 12 / 14 / 25 / 27`，默认选中今天（周日 27 条），条目链到 `bgm.tv`，点 tab 换日并重算条数，缓存七天数与原数据一致；聊天页一屏 `scrollHeight == clientHeight == 900`、输入条 bottom 848，悬浮气泡在该页自动收起、离开恢复；`sakuga-button` 已 upgrade、圆角 999px、字体跟站内，按下时 `transform = matrix(1.106, 0, 0, 0.645, 0, 0)`（压扁）、松开回到 `none`，主 CTA 实心墨块，暗色 `--sk-ink:#ffffff` / `--sk-card:#000000`，亮色翻成 `#080808` / `#ffffff` 且副按钮字为深墨；canvas 存在、暗色 `filter: invert(1)` 且有实际像素；桌面与手机 0 pageerror / 0 console error / 0 失败请求；手机 390 px 箭头隐藏、页码保留、CTA 在视口内、新番表 7 tab 可用、聊天页 `fit=true`。逐项数据见 [qa-report.json](qa-report.json) 的 `v10_deck_calendar_sakuga`。原始脚本 `qish_v10_qa.py` 在临时目录，不随站点发布。

**v9.1（2026-12-26，本机 Microsoft Edge / Playwright，1440 × 1000 / 390 × 844）**：聊天界面重做成 QQ 那种会话窗后复测——`site-version=qish-nest-v9.1`；区块窗口 1328 × 711 内消息按时间从上往下、少的时候贴底；两条分隔条 `今天 17:00` / `今天 23:59` 正常插入；自己的气泡背景 `#f3f3f3`、文字 `#000`（暗色），别人气泡 `rgba(255,255,255,.09)`、文字 `#f3f3f3`，黑白两套对比都够；悬停自己的消息时「撤回」`opacity=1` 且单行显示；移动端悬浮窗 370 × 510 不压气泡也不压收音机；0 console error / 0 pageerror。

**v9（2026-12-26，本机 Microsoft Edge / Playwright，1440 × 900 / 390 × 844）**：真实登录 + 真实写入**在本机无法端到端验证**（这台机器到 `*.supabase.co` 的请求会被代理返回 HTTP 404，不是干净的超时），所以分两轮：①**无网络冒烟**——`site-version=qish-nest-v9.1`、导航 7 项、0 console error / 0 pageerror、0 失败请求，移动端 390 px 0 横向溢出，气泡 44 × 44 在收音机上方（`overlap=false`），悬浮窗 374 × 370 打开后不压气泡也不压收音机；②**假客户端全链路**（拦截 `vendor/supabase.min.js`，不替代真实账号实测）——登录态 `is-logged`、聊天室 3 条（自己的 1 条带「撤回」）、状态牌「直接推送」；悬浮窗发一条后 4 条且输入框清空、最后一条文本正确；区块发一条 → 5 条；撤回最新 → 4 条；模拟新消息 → 未读 1、气泡徽标显示「1」，打开后归零隐藏；选图后 `pendingAvatar` 为 `data:image/webp;base64…`，填昵称「窝里的QISH」+ 13 字简介 → 保存提示「资料已保存，聊天和留言里的头像也一起换了。」，胶囊与聊天头像换成 data URL、昵称同步，依次推 `public_user_list`、`qish_profile`；未登录时聊天可读不可发，点输入区弹出登录框。0 console error / 0 pageerror / 0 失败请求。

已知限制：真实头像上传到云端、真实聊天写入 / 撤回 / RLS 判定只能在线上由你实测一次；`public_user_list` 是否允许 upsert 自己那一行沿用旧站行为，未在真实环境复核。

**v8（2026-12-26，本机 Microsoft Edge / Playwright，1440 × 900 + 390 × 844）**：页面 0 异常；`site-version=qish-nest-v8`；导航 6 项；账号胶囊存在，登录态下有 `is-logged`、昵称与菜单；留言板面板改用 `z-index:2` 后**黑 / 白两套主题都不再透出背景墙**；未登录且云端不可达时显示「连不上 Supabase，检查一下网络或代理。」而不是空白；移动端 0 横向溢出，账号按钮 36 × 34、登录框 370 × 414。

登录态与云同步因为**本机到 `*.supabase.co` 网络不通**，改用拦截 `vendor/supabase.min.js` 的假客户端做接线验证（不替代真实账号实测）：云端 1 部番剧 + 本机 1 部 → 合并后番剧架 2 部；云端进度第 12 页 vs 本机第 5 页 → 取较新的第 12 页，首屏按钮变「接着读 · 第 12 页」、`resume=11`；留言列表 2 条里只有自己的那条有删除按钮；发一条后变 3 条、输入框清空；改昵称保存后胶囊与留言身份同步更新；退出后胶囊回到「登录」、留言框禁用。

**v7（2026-12-26，本机 Microsoft Edge / Playwright，1440 × 900 + 390 × 844）**：控制台 0 error / 0 warning，页面 0 异常，0 失败请求。实测：`site-version=qish-nest-v7`；墙 **156 个 `#manga-wall img` 全部加载成功、7 行、`qish-manga-wall-v3`**；`#live-canvas` 计算 `filter = saturate(1.16) contrast(1.02)`（彩色）；漫画架 36 张缩略图全部加载、桌面 9 列；阅读器打开后页码 `01`、按 `→` 变 `02`、`Esc` 正常关闭；收音机默认 `data-mode=collapsed`（235 × 48 胶囊），收起状态下点播放能播（`currentTime` 前进）、曲长 150 s、展开后 336 × 72 且在视口内、歌单 3 首；移动端收起胶囊 235 × 48 位于左下、展开 374 px 不溢出，横向溢出 0。

v6（保留）：本地 **110 / 110** 项自动检查通过，线上 HTTPS 冒烟 **43 / 43** 项通过，合并 **153 / 153 项通过**，`failed = []`。原始数据见 [qa-report.json](qa-report.json)，逐项摘要见 [QA_REPORT.md](QA_REPORT.md)。

关键实测：

- **墙素材**：96 个 `#manga-wall img` 全部加载成功，去重后 48 个源文件，`QISH_MANGA_WALL.version = qish-manga-wall-v2`，墙内旧 `svg/use` 数量 0；6 个 `.wall-track` 的 `normal / reverse` 交替，650 ms 内 6 / 6 行 transform 变化，6 行两份组宽差 < 0.002 px。
- **黑白外壳 + 原色媒体**：本地 QA 扫描全部样式表文本——没有任何非中性颜色；`#live-canvas` 计算后 `filter` 含 `grayscale(1) contrast(1.06)`；**Bangumi 封面与相册缩略图 / 大图的计算 `filter` 为 `none`（彩色）**；白主题墙图 `invert(0)`、黑主题 `invert(1)`，刷新与深滚切换都保持。`html` 内联 SVG、favicon 没有残留彩色值。v6 初次 QA 曾发现的新分页文字两处轻微紫灰被清零为纯中性灰。
- **对比度**：9 组关键正文纯底最低 12.29:1（黑）/ 9.74:1（白）；按墙 opacity 叠上最坏满墨后最低 **7.82:1（黑）/ 5.76:1（白）**。同时墙图仍保持 0.185（黑）/ 0.22（白）的透明度，漫画分镜依然可见。
- **主题与背景**：七表面在暗色全为 `rgb(0,0,0)` / `background-image:none`，亮色全为 `rgb(255,255,255)` / none；白色墙面正相、黑墙面反相；reload 持久；深滚切换即时。
- **功能回归**：Bangumi 真实公共 API 搜「孤独摇滚」12 条（首条「孤独摇滚！」）→ 找到 19 部、共 2 页；「命运石之门」找到 52 部、共 5 页，点下一页请求 `offset=12` 且内容换页，跳页到第 3 页、末页显示余量、首页回到第 1 页；只选筛选（关键词留空）也搜出结果并带总页数；添加一条 → `01` / localStorage 1 条、刷新仍保留、清空后为空；相册导入 3 张 / 灯箱 / 删除 / 清空 / 持久化；梓模型 928 × 2804、视线与头部跟随、眨眼 `[0,1]`、无左眼写入、待机摆动与呼吸正常；所有断点无横向溢出。
- **线上（v7 已发布并复测）**：<https://elibertoandres49-oss.github.io/yoru-observatory/> 标题 `QISHの窝 · 个人博客`、`<meta name="site-version" content="qish-nest-v7">`；线上 156 个墙图 **156 / 156 加载成功**、`qish-manga-wall-v3`、梓画布计算 `filter = saturate(1.16) contrast(1.02)`；36 张漫画缩略图 36 / 36 加载成功，阅读器打开为 `01`、按 `→` 变 `02`、页面图有内容；收音机默认收起、点播放后 `paused=false / t≈0.54 s / duration 150 s`；console 0 error、0 pageerror、0 失败请求。

### 复现 / 重新生成

```powershell
python tools\build_manga_assets.py       # ZIP → assets/manga-wall + assets/manga + 两份 data.js
python qa\qish_nest_qa.py                # v6 本地 110 项
python qa\qish_nest_live.py              # v6 公开 HTTPS 43 项
python qa\merge_qish_nest_report.py      # → qa-report.json
python qa\capture_qish_nest_previews.py  # 重拍 screenshots/ 与 assets/og-cover.jpg
```

v7 的浏览器验收脚本不随站点发布（在临时目录跑），只依赖 `python -m http.server` 与 Playwright；站点本身不需要任何构建步骤。

## 部署

纯静态站点，所有资源均相对路径。当前仍托管于原公开地址：

<https://elibertoandres49-oss.github.io/yoru-observatory/>（仓库名沿用 `yoru-observatory`）。

服务器只需正常返回静态 `.html / .css / .js / .json / .moc3 / .png / .webp`；用户相册不经过服务器。番剧架与阅读进度、留言板走用户自己的 Supabase 项目（`gmrzngjwwqftkwatrqcd`），GitHub Pages 本身仍然没有任何后端代码。

**上线三步**：① 在 Supabase SQL Editor 跑一次 `supabase/account-setup.sql`（v8）与 `supabase/v9-profile-chat.sql`（v9）——**v10 不需要任何新表**；② `git add -A && git commit && git push` 到 `main`；③ 打开线上地址，右上角登录一次，改一次资料、发一条聊天、删掉它，确认读写和撤回都正常。

v10 起页面是横向翻页的静态站，GitHub Pages 照常托管即可；新番时间表是浏览器直连 `api.bgm.tv` 的公开接口，第一次进第 04 页时才会有这一个外部请求。

## 说明

- 背景漫画页由用户提供，著作权属于原权利人；本站仅按用户要求用于背景拼贴。详见 [NOTICES.md](NOTICES.md)。
- 「梓」是用户为 Live2D 看板娘指定的名字；欢迎气泡与看板标签仅作轻量展示包装，不代表模型原权利人的官方名称或授权。
- Bangumi 番剧名称、封面与资料权利属于各自权利人；站点只在主动搜索时展示并链接回 `bgm.tv`，不预置、不缓存到服务器，也不上传用户本机收藏。
