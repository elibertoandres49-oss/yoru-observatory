# 第三方组件、素材与隐私说明

本目录是 **QISHの窝**——以 QISH 为主角的黑白漫画风个人博客：流动漫画墙来自用户提供的 ZIP 漫画页，站点外壳为纯黑 / 白 / 灰阶配色，带 Bangumi 番剧架、**新番时间表**、本地图片分区、漫画册、窝内收音机、留言板、聊天室与轻量 Live2D 看板娘，整站**按页左右翻**。站点外壳是黑白的，但 **Bangumi 番剧封面与用户相册照片保留原本的颜色**。账号、留言、头像资料与聊天走用户自己的 Supabase 项目（见第 9、9.1 节）。

## 1. 运行库

| 组件 | 版本 | 站点内位置 | 许可 / 说明 |
| --- | --- | --- | --- |
| **Live2D Cubism Core for Web** | 5.1.0（05.01.0000） | `vendor/live2dcubismcore.min.js` | © Live2D Inc. 专有软件。此处仅作为本地 Live2D 模型运行的 SDK 内核使用，受 **Live2D Cubism SDK Release License** 约束。不得把该文件单独提取、修改或用于未获授权的商业产品；对外发布或商用前请自行确认适用的 SDK 许可等级与署名要求。 |
| **PixiJS** | 6.5.10 | `vendor/pixi.min.js` | MIT License · https://github.com/pixijs/pixijs |
| **pixi-live2d-display** | 0.4.0（Cubism 4 browser build） | `vendor/pixi-live2d-display-cubism4.min.js` | MIT License · https://github.com/guansss/pixi-live2d-display |
| **supabase-js** | 2.45.0（UMD） | `vendor/supabase.min.js` | MIT License · https://github.com/supabase/supabase-js |
| **sakuga-vfx** | v2（`button/button.js`，145,385 B） | `vendor/sakuga-vfx/button.js` | MIT License · Copyright (c) 2026 Justin Finkelman · https://github.com/finktheartist/sakuga-vfx · 完整许可原文见 `vendor/sakuga-vfx/LICENSE`。文件按上游原样使用，未修改源码；站点只通过 CSS 变量、`::part(button)` 与 `fx.tune` 做外观适配。 |

`vendor/` 中除 v8 新增的 `supabase.min.js`、v10 新增的 `sakuga-vfx/` 外，其余文件内容与用户提供的原始 Live2D 交付包一致，未作修改。各项目的版权归原作者所有，许可文本以其上游仓库 / 发行包为准。

## 2. 背景漫画墙：用户提供的漫画页

- **素材来源**：用户指定 `A:\qq\5821948a5f6b9a4f93e6c575.zip` 内的 36 张 JPG（约 800 × 1160 的黑白漫画页，中文版）。这些漫画页及其角色、画面、对白不是本项目原创，权利属于原作品及原出版 / 翻译相关权利人。本项目不因收录、裁切或灰度处理而取得这些漫画素材的任何权利。
- **处理方式（v7）**：`tools/build_manga_assets.py` 从该 ZIP 读取图片，以页面自然留白切出 **84 个分镜内容带**，缩为 560px 宽的灰度 WebP 放入 `assets/manga-wall/wall-01.webp … wall-84.webp`；`wall-data.js` 只保存路径与 7 行排布（78 块 × 2 份）。同一脚本另把 36 页整页缩为 800px 宽 WebP 放入 `assets/manga/`，供「05 漫画册」阅读器使用。原始 ZIP 不在站点内，原图也未上传。
- **用途边界**：这些裁切页与整页仅按用户要求用于这一个个人博客的背景拼贴与漫画册阅览。若要将站点公开传播、商用、用于其它项目，或站点的公开范围超过用户已取得许可的范围，请先确认原漫画素材的授权。该扫描件带汉化组与图源水印，页面已在区块说明中注明版权归原作者与汉化组，仅供个人收藏展示。
- 之前的版本使用本项目自绘的几何 SVG 分镜；从 v5 起这些旧矢量分镜已全部移除，页面不再包含它们。

## 3. Live2D 模型与看板娘「梓」

- `model/` 内的 `SingleEye.moc3`、`SingleEye.model3.json`、`SingleEye.cdi3.json`、4 段 `.motion3.json` 与 `SingleEye.4096/texture_00…03.png` 来自用户提供的 **`SingleEye_Yoru_Live2D/SingleEye_Yoru`** 交付包，未重新绘制、重新绑定、替换或改动贴图。**v7 起画布按贴图原色显示**（仅 `saturate(1.16) contrast(1.02)` 轻微校正），原始模型文件仍为原样。
- 本版按用户要求仅把模型用作首页的轻量看板娘，并称其为 **「梓」**。这个名字及欢迎气泡是用户指定的展示包装，并非模型文件自带名称，也不代表原权利人官方设定或授权声明。
- 本版 `assets/` 包含 `og-cover.jpg`（1200 × 750 黑白封面）、`manga-wall/` 与 `manga/` 的用户素材裁切、以及 `music/` 的示例音频；之前版本的手稿 / 旧立绘不在本站内。`screenshots/` 全部是本版运行画面的预览。
- 原始模型、贴图与相关素材的权利属于原权利人；本项目不对这些美术 / 模型素材授予任何新许可。

- **v10.3 桌宠图**：`assets/desk-pet/wave.webp`、`cat.webp`、`question.webp`、`sleep.webp` 四张透明小图是从用户提供的「梓」角色表情设定图（1440 × 906 的参考图）裁切、去白底并缩成 WebP 的展示用 chibi 图，不是本项目原创美术；角色 / 插画权利属于原权利人。它们只按用户要求用于网站左下角桌宠的换姿势展示，随站点文件一并提供；若需另作他用，请先确认原图授权。

- **v10.4 个人主页 / 封面**：昵称、头像、简介、主页背景和最近 3 条公开足迹会通过站内的「我的个人主页」对任何访客公开（聊天 / 留言头像可点入）。主页背景保存在 `qish_profile.bio` 的 v2 envelope 内，可以是四个 CSS 预设（墨纹 / 白纸 / 网格 / 暮色）之一或你在浏览器里裁成 960 × 320 WebP 后得到的 data URL；**不要上传含有住址、证件、私人联系方式等敏感信息的背景图**。上传前可随时换成预设或恢复默认，公开数据可在个人资料窗口更新。
- **v10.5 音游安利所 / 音游电台**：`rhythm-data.js` 里的 13 个游戏名、厂商、平台、价格提示和简介是本站私心整理的推荐文字，不是官方文案；每张卡只放指向 TapTap / 官方网站 / Steam 页面 / 官方游戏站的外链，不包含游戏截图、曲目音频、谱面、标志素材或下载。价格、平台、语言和运营状态以官方页面为准。游戏名、角色、音乐等权利属于各公司 / 作者；如权利人希望移除某条推荐或链接，可直接改 `rhythm-data.js` 的对应条目。**音游电台的三首音频就是仓库原有 `assets/music/track-01…03.m4a` 的 AI 生成示例器乐，不是任何商业音游的歌曲**；电台只复用 NEST RADIO 的站内播放器，不抓取、不内嵌第三方音乐流。用户填写的音游履历与简介 / 主页背景一样公开在个人主页，请不要写手机号、住址等私人信息。

- **v10.6 音游库扩至 50 款**：在 v10.5 的 13 款基础上，按 616.sb 的公开目录（2026-12-27 读取，43 个条目）补充，并保留本站原有的 PC / 街机向作品；其中 Heaven Burns Red、Phigros: Glaciaxion World 经资料核对分别是 RPG 与视觉小说，不当作音游收录。本站仍只保存游戏名、厂商、玩法 / 难度等编辑标签与官网 / 商店外链，不包含 616.sb 或游戏方的图标、截图、曲目、谱面、APK 或下载。`kinds` 等标签为编辑性整理，非官方分类，价格 / 平台 / 运营状态以官方为准。

- **v10.7 四万分之一 · 窝内文字卡包**：`assets/gacha/cards.json` 的角色名、日文名、性别、稀有度、作品索引 / 作品名 / 年份 / 媒介来自 ani.linxy.dev 的公开卡池文件（2026-12-27 读取；其来源为 Bangumi 番组计划等公开资料；本站只取上述事实型文字字段，未下载原站的角色立绘、图标、音频或代码素材）。`gacha.js` 的卡面排版、六维数值（由卡 id + 稀有度确定性派生）、包面与交互均为本站自制；和 ani.linxy.dev、Bangumi 及其权利人没有隶属、赞助或背书关系。角色名、作品名等权利仍属原权利人；抽卡进度仅存本机 `localStorage["qish-gacha-v1"]`，不会上传，也不与账号系统同步。如原卡池数据更新，可在 `assets/gacha/cards.json` 重新导出一份替换。

- **v10.8 卡面角色立绘**：v10.7 的文字卡现已增加角色图片，但图片**不在本站包里**：浏览器按 `https://ani-img{id%3}.linxy.dev/{id}.webp` 从原站图床实时加载（`referrerpolicy="no-referrer"`、`loading="lazy"`）。这些图片来自 ani.linxy.dev / 原权利人，本站没有重新绘制、再分发或打包，也没有取得任何独占许可；若原站 / 权利人要求下架相关图片，可删除 `gacha.js` 的 `artUrl()` 图片加载逻辑或整页 `gacha.js` 并保留文字版。`gacha.js` 新加的翻牌、射线、环、闪白、巨字水印与品质动画均为本站 CSS / JS 原创；`prefers-reduced-motion: reduce` 会关闭这些关键帧。若图床无法访问，卡面自动退回文字与字形回退。

- **v10.9 开包流程参考 100bcards（MIT）**：v10.9 的「初始 10 个基础包、点击或向右拖动封口、下一包回卡包堆、第一包之后出现全开 / 基础包十连、每 2 分钟补 1 包」交互，参考了 **100bcards · 1000亿分之一**（<https://github.com/eric-thy/100bcards>，MIT License，Copyright (c) 2026 eric-thy）与 **ani.linxy.dev · 四万分之一** 的实际开包流程。MIT 许可全文与来源说明随包放在 `assets/gacha/LICENSE-100bcards.txt`、`assets/gacha/THIRD_PARTY.md`。本项目的抽卡数据仍是 41,899 个二次元角色的文字卡池，卡面排版、六维、动画与 UI 为本站自写；**没有使用 100bcards 的人物资料、文案、像素头像、卡面或任何人类内容**。100bcards README 指出其人物内容与素材不属于 MIT 许可，本站在此再次注明未使用该部分。

- **v11.1 卡包种类与成就**：22 种卡包的种类名称、过滤维度（媒介 / 年代 / 性别 / 年龄 / 属性）与部分成就名称 / 天梯结构参考 [ani.linxy.dev](https://ani.linxy.dev/) 的 `anime-pool.js` / `anime-trophy.js` 公开玩法；具体过滤、卡数、概率和实现以 QISHの窝自己的 41,899 字卡池与代码为准。成就进度只保存在本机 `localStorage["qish-gacha-v1"]`。未新增打包任何原站图片 / 音效；角色立绘仍是 ani-img 图床外链；100bcards MIT 许可仍见 `assets/gacha/LICENSE-100bcards.txt`。

## 4. Bangumi 番剧资料与服务

- 「03 番剧架」通过 **Bangumi 番组计划** 公开 API 获取动画条目：`POST https://api.bgm.tv/v0/search/subjects?limit=12&offset=…`，关键词由用户在搜索框输入，`filter.type=[2]` 筛选动画、`nsfw=false`；封面 URL 来自 API 的 `images` 字段（`https://lain.bgm.tv/r/400/...`）；标题链接到 `https://bgm.tv/subject/{id}`。
- **多条件搜索 / 分页**：v6 起关键词可留空，用户可再按类型标签（TV / 剧场版 / OVA / OAD / WEB / 动态漫画）、年份、最低评分、排序（相关度 / 热度 / 排名 / 评分）与标签筛选；这些条件会作为 `filter.tag`、`filter.air_date`、`filter.rating` 和 `sort` 发送给上述 Bangumi 公开搜索接口。页面显示 Bangumi 返回的 `total` 换算出的「共 n 页」，每次只按当前页请求 12 条（`offset`），不会抓取或缓存整份检索结果。
- 番剧标题、日文原名、年份、话数、评分、排名、简介、封面等权利属于 Bangumi 及各自作品 / 图片权利人。本站只在用户主动搜索时展示这些公开资料并链接回 Bangumi，不预置、不缓存到服务器，与 Bangumi 无隶属或授权关系。
- **原色显示**：v6 起 Bangumi 封面按远端原图颜色显示（`.anime-poster img { filter: none }`）；此前版本曾把封面转灰，现已取消。不修改远端原图，也不下载保存到本站服务器。
- **本机收藏**：保存在 `localStorage["qish-bangumi-shelf-v1"]` 的最小字段（数字 id、中文标题、原名、封面 URL、年份、话数、评分 / 排名如返回、状态、添加时间、来源标记）；仅当前浏览器 / 当前站点源可见，无 Bangumi 登录或账号同步，不上传服务器。清空本机番剧架不影响 Bangumi 账号。换浏览器 / 设备不带收藏。
- 预览截图里的番剧封面与条目是 QA 时真实搜索并加载的公开内容，不是站点预置；访客首次打开时本机架子为空，必须自行搜索。API 可能超时、限流或数据变化，页面提供错误提示与已保存本机列表；封面加载失败时有灰度首字占位。
- **新番时间表（v10）**：第 04 页读取 Bangumi 的公开每日放送接口 `GET https://api.bgm.tv/calendar`（请求头带 `Accept: application/json`），把返回的七天条目归一成中文星期 + 条目列表：标题取 `name_cn || name`、封面取 `images.common / medium / grid / small`（`lain.bgm.tv`）、评分取 `rating.score` 与 `rating.total`、首播日取 `air_date`；条目标题链接到 `https://bgm.tv/subject/{id}`。**该接口只提供"周几放送"与首播日期，不提供具体放送时刻**，因此页面不显示、也不推测任何具体时间点，只写「以官方公告为准」。结果缓存在 `localStorage["qish-calendar-v1"]`（`{at, days}`），6 小时内直接用缓存、过期先显示旧数据再静默刷新；不写入服务器、不预置任何条目。只有访客第一次切到第 04 页时才会发出这一个外部请求。
- 番剧标题、日文原名、封面、评分与首播日期等权利属于 Bangumi 及各自作品 / 图片权利人。
- Bangumi 名称与相关标识为 Bangumi 方名称；本站仅链接并调用其公开 API，未使用其官方 Logo 作为品牌。

## 5. 收音机示例曲（v7）

`assets/music/track-01.m4a … track-03.m4a` 是本次用 AI 音乐工具生成的 **三首纯器乐示例曲**（约 150 / 140 / 130 秒），仅为让播放器开箱可听，不是从任何商业作品采样或翻录。它们可以随时删掉，换成自己的音频：把文件放进 `assets/music/`，改 `assets/music/playlist.js` 即可。若换成第三方音乐，请自行确认该音频在你站点的公开播放授权。

## 6. QISH 资料与文案

- 站内 QISH 资料来自用户提供的 `QISH.github.io-main` 旧站与公开 GitHub 资料：网名 **QISH**、口头禅 **ovo**、喜欢动画 / 漫画 / 游戏 / 音乐，以及旧站的追番表、Rhythm 4K、聊天室、合成大千世与项目页链接。未使用旧站蓝发头像，改用原创 Q 字母圆形标志。
- 没有引入真实姓名、生日、学校、职业、住址、私人邮箱或具体最喜欢的番剧名等未经确认的信息；旧站示例邮箱 `qish@example.com` 未使用。作者卡的「二次元住民 / 业余开发者」「动画宅 · 游戏玩家」只是对已知兴趣的轻量概括，可在 `index.html` 修改。
- 站内介绍文案（关于我三章、看板娘欢迎气泡、番剧架说明、页尾等）是为这个个人博客写的展示文字，不代表官方设定；日志文章已随「删除日志板块」全部移除，不再包含在本站。

## 7. 字体

页面只使用本机已安装字体的 CSS 字体栈（如 Noto Sans SC、Noto Serif SC、Bahnschrift、Arial Black、Cascadia Mono、Consolas、Noto Sans JP、楷体、微软雅黑与通用回退族）；**没有打包、下载或嵌入任何字体文件**，也没有发出字体网络请求。

## 8. 网络、本地存储与隐私

- **初次打开**：不发出外部请求，也不会自动播放音频。页面、模型、运行库、84 个背景 WebP、36 页漫画缩略图、字体与主题都由本站 / 本机提供；音频是 `preload="none"`，只有点击播放才开始读取本地 `.m4a`。用户主动搜索 Bangumi 或已有收藏开始加载封面时，浏览器才会向 `api.bgm.tv` / `lain.bgm.tv` 请求；条目标题链接（`bgm.tv`）只有点击才会打开。
- **黑白主题偏好**：`localStorage["qish-blog-theme"]` 保存 `dark` / `light`；`<head>` 内联脚本首次绘制前恢复。键名沿用上一版。
- **本机番剧架**：`localStorage["qish-bangumi-shelf-v1"]`；可逐条移除或清空；清除浏览器站点数据也会删除。界面外框是黑白漫画 UI，番剧封面按原色显示。
- **新番表缓存（v10）**：`localStorage["qish-calendar-v1"]` = `{at, days}`，只存 Bangumi 公开返回的标题、封面地址、评分、首播日与星期分组，6 小时后视为过期；仅当前浏览器可见，不上传。
- **收音机偏好**：`localStorage["qish-music-v1"]`（音量、循环模式、当前曲目）与 `qish-music-v1-view`（收起 / 展开），只存在本机，不上传，也不含任何账号信息。
- **登录之后的网络请求（v8）**：没有登录态时，Supabase 客户端根本不会初始化，首屏仍是 0 个外部请求；只有点「登录」按钮，或滚动到 06 留言板时，页面才向 `gmrzngjwwqftkwatrqcd.supabase.co` 发起请求（登录、拉取自己的同步数据、读留言）。未登录访问留言板只会读取公开留言列表，不写入任何东西。
- **用户导入的照片**：IndexedDB 数据库 **`qish-after-school-gallery`**，对象仓库 `photos`，Blob 保存在当前浏览器（库名沿用上一版）。照片不上传、不被其他访客看到、不用于分析 / 广告 / 训练。**v6 起缩略图与灯箱大图按原图颜色显示**（相册不再有灰度滤镜），原图数据保持原样；可逐张删除或清空。
- 照片、本机番剧收藏与主题偏好按浏览器和站点源（协议 + 域名 + 端口）隔离，不跨设备同步。浏览器禁用本地存储时，照片可能只保留在本次会话，页面会提示；本机收藏可能刷新后不保留。
- 没有第三方 iframe、广告、分析脚本或追踪像素。`serve_site.py` 只监听 `127.0.0.1` 用于本地预览；线上 GitHub Pages 按其政策处理常规访问日志，Bangumi 按其政策处理 API 请求；站点自身不收集访客数据，不上传访客本地收藏或照片。

## 9. 账号系统、云同步与留言数据（v8）

- **同一个账号池**：本站没有自己的后端，账号、番剧架与阅读进度、留言板都走用户自己的 **Supabase** 项目（`https://gmrzngjwwqftkwatrqcd.supabase.co`，与用户旧站 QISH 小站是同一个项目）。注册 / 登录由 Supabase Auth（邮箱 + 密码）完成，本项目只使用其公开的 anon key，不接触服务端密钥。
- **哪些数据会离开本机**：登录后，番剧架的条目摘要（id、标题、原名、封面 URL、年份、话数、评分 / 排名、状态、添加时间）与漫画阅读页码会写入该项目的 `public.qish_user_state`；留言（昵称 + 正文 + 时间 + 用户 id）写入 `public.qish_guestbook`。**相册照片永不上传**，仍只存在当前浏览器 IndexedDB 中。
- **留言是公开的**：`qish_guestbook` 对所有访客可读。站点只展示昵称与正文，不展示邮箱；删除只对自己那条开放（RLS 策略限制 `user_id = auth.uid()`）。
- **本机会话**：Supabase 会话保存在 `localStorage["qish-auth-v1"]`，与旧站共用同一个 key，所以两个站点的登录状态互通；退出登录会清掉该键。清除浏览器站点数据等于在本机登出。
- **第三方处理**：Supabase 按其自身条款与隐私政策处理这些数据（含邮箱与密码哈希）；GitHub Pages 只按政策记录常规访问日志。本站自身不做统计、不做广告、不接入任何分析或追踪脚本。
- **建表脚本**：`supabase/account-setup.sql` 需要在 Supabase 控制台手动执行一次，用于创建上述两张表与对应的行级安全（RLS）策略；文件内只包含建表、策略与授权语句，不含任何密钥。

## 9.1 头像与聊天数据（v9 补充）

- **文件与系统库**：Supabase SDK `@supabase/supabase-js@2.45.0`（UMD 构建）已经放在 `vendor/supabase.min.js`，随站点一起发布，不引 CDN；它的 MIT 许可与版权声明见第 1 节。站点仍无任何构建步骤。
- **头像**：用户自己选的图会在浏览器里被居中裁成方图、缩到 160 × 160、压成 WebP，再以 data URL 存进该项目的 `public.qish_profile.avatar`。**这张图是公开可读的**（所有访客都能看到聊天和留言里的头像），所以别拿它当私密照片。头像不上传到任何第三方图床，也不经过 GitHub Pages 服务器。
- **简介**：`public.qish_profile.bio`，最长 80 字，同样公开可读；写权限只对自己那一行（RLS：`user_id = auth.uid()`）。
- **聊天**：`public.qish_chat` 存昵称、正文（≤ 300 字）、时间与用户 id，**所有访客可读**；登录后只能插入 `user_id` 为自己的行，也只能删自己的行。默认 8 秒轮询；若项目开了 Realtime，会改用 WebSocket 推送。
- **不存什么**：聊天与资料都不存邮箱、不存 IP、不做统计；相册照片、番剧架与阅读进度之外的本机数据仍然留在本机。
- **建表脚本（v9）**：`supabase/v9-profile-chat.sql` 同样需要在 Supabase 控制台手动执行一次，用于创建 `qish_profile` / `qish_chat` 两张表与对应策略；文件内只包含建表、策略、授权语句与一句可选的 Realtime 发布语句，不含任何密钥。

## 10. 商用 / 公开传播提醒

若要把本站或其中素材用于公开传播、直播、游戏、虚拟主播、商业宣传等，请先确认：

1. 用户提供的 36 页漫画及其裁切分镜（`assets/manga-wall/`）与整页（`assets/manga/`）的著作权与使用许可范围；本项目只按用户指示用于此处拼贴与阅览，不授予任何新许可；
2. 原始角色插画与 Live2D 模型素材的版权归属及授权；
3. Live2D Cubism Core / SDK 的许可与署名要求；
4. Bangumi 番剧标题、封面与资料的使用边界；
5. `assets/music/` 内示例曲（AI 生成）或你替换进来的音乐在本站的公开播放授权；
6. 「梓」看板娘命名、页面文案与黑白界面设计是否符合你的使用场景；
7. 留言板、头像资料与聊天室存进 Supabase 的内容是否适合公开（三者对所有访客可见）；
8. Bangumi 每日放送资料（新番时间表）与 `sakuga-vfx`（MIT）在公开传播场景下的署名与使用边界。

以上提示不构成法律意见；具体以各权利人许可条款为准。
