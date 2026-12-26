# 第三方组件、素材与隐私说明

本目录是 **QISHの窝**——以 QISH 为主角的黑白漫画风个人博客：流动漫画墙来自用户提供的 ZIP 漫画页，界面为纯黑 / 白 / 灰阶配色，带 Bangumi 番剧架、本地图片分区与轻量 Live2D 看板娘。

## 1. 运行库

| 组件 | 版本 | 站点内位置 | 许可 / 说明 |
| --- | --- | --- | --- |
| **Live2D Cubism Core for Web** | 5.1.0（05.01.0000） | `vendor/live2dcubismcore.min.js` | © Live2D Inc. 专有软件。此处仅作为本地 Live2D 模型运行的 SDK 内核使用，受 **Live2D Cubism SDK Release License** 约束。不得把该文件单独提取、修改或用于未获授权的商业产品；对外发布或商用前请自行确认适用的 SDK 许可等级与署名要求。 |
| **PixiJS** | 6.5.10 | `vendor/pixi.min.js` | MIT License · https://github.com/pixijs/pixijs |
| **pixi-live2d-display** | 0.4.0（Cubism 4 browser build） | `vendor/pixi-live2d-display-cubism4.min.js` | MIT License · https://github.com/guansss/pixi-live2d-display |

`vendor/` 中文件内容与用户提供的原始 Live2D 交付包一致，未作修改。各项目的版权归原作者所有，许可文本以其上游仓库 / 发行包为准。

## 2. 背景漫画墙：用户提供的漫画页

- **素材来源**：用户指定 `A:\qq\5821948a5f6b9a4f93e6c575.zip` 内的 36 张 JPG（约 800 × 1160 的黑白漫画页，中文版）。这些漫画页及其角色、画面、对白不是本项目原创，权利属于原作品及原出版 / 翻译相关权利人。本项目不因收录、裁切或灰度处理而取得这些漫画素材的任何权利。
- **处理方式**：`qa/build_manga_wall_assets.py` 从该 ZIP 读取图片，以页面自然留白裁出 48 个分镜内容带，缩为 720px 宽的灰度 WebP 放入 `assets/manga-wall/wall-01.webp … wall-48.webp`；`wall-data.js` 只保存 48 个相对路径与 6 行排布。原始 ZIP 不在站点内，原图也未上传；站点里只有裁切后的 48 张 WebP。
- **用途边界**：这些裁切页仅按用户要求用于这一个个人博客的背景拼贴（6 行 × 8 块 × 2 份、黑白主题下正相 / 反相流动）。若要将站点公开传播、商用、用于其它项目，或站点的公开范围超过用户已取得许可的范围，请先确认原漫画素材的授权。`qa/manga_wall_assets/manifest.json` 及 `tiles_contact.jpg` 是本次处理留档，位于上级工作区、不对外提供下载。
- 之前的版本使用本项目自绘的几何 SVG 分镜；从 v5 起这些旧矢量分镜已全部移除，页面不再包含它们。

## 3. Live2D 模型与看板娘「梓」

- `model/` 内的 `SingleEye.moc3`、`SingleEye.model3.json`、`SingleEye.cdi3.json`、4 段 `.motion3.json` 与 `SingleEye.4096/texture_00…03.png` 来自用户提供的 **`SingleEye_Yoru_Live2D/SingleEye_Yoru`** 交付包，未重新绘制、重新绑定、替换或改动贴图。本站以 CSS 灰度滤镜显示画布，原始模型文件仍为原样。
- 本版按用户要求仅把模型用作首页的轻量看板娘，并称其为 **「梓」**。这个名字及欢迎气泡是用户指定的展示包装，并非模型文件自带名称，也不代表原权利人官方设定或授权声明。
- 本版 `assets/` 只包含 `og-cover.jpg`（新版首页截图生成的 1200 × 750 黑白封面）与 `manga-wall/` 的用户素材裁切；之前版本的手稿 / 旧立绘不在本站内。`screenshots/` 全部是本版运行画面的预览。
- 原始模型、贴图与相关素材的权利属于原权利人；本项目不对这些美术 / 模型素材授予任何新许可。

## 4. Bangumi 番剧资料与服务

- 「03 番剧架」通过 **Bangumi 番组计划** 公开 API 获取动画条目：`POST https://api.bgm.tv/v0/search/subjects?limit=12&offset=…`，关键词由用户在搜索框输入，`filter.type=[2]` 筛选动画、`nsfw=false`；封面 URL 来自 API 的 `images` 字段（`https://lain.bgm.tv/r/400/...`）；标题链接到 `https://bgm.tv/subject/{id}`。
- 番剧标题、日文原名、年份、话数、评分、排名、简介、封面等权利属于 Bangumi 及各自作品 / 图片权利人。本站只在用户主动搜索时展示这些公开资料并链接回 Bangumi，不预置、不缓存到服务器，与 Bangumi 无隶属或授权关系。
- **灰度显示**：Bangumi 封面原图为彩色时，界面通过 `.anime-poster img { filter: grayscale(1) … }` 统一显示成黑白，不修改远端原图，也不下载保存到本站服务器。
- **本机收藏**：保存在 `localStorage["qish-bangumi-shelf-v1"]` 的最小字段（数字 id、中文标题、原名、封面 URL、年份、话数、评分 / 排名如返回、状态、添加时间、来源标记）；仅当前浏览器 / 当前站点源可见，无 Bangumi 登录或账号同步，不上传服务器。清空本机番剧架不影响 Bangumi 账号。换浏览器 / 设备不带收藏。
- 预览截图里的番剧封面与条目是 QA 时真实搜索并加载的公开内容，不是站点预置；访客首次打开时本机架子为空，必须自行搜索。API 可能超时、限流或数据变化，页面提供错误提示与已保存本机列表；封面加载失败时有灰度首字占位。
- Bangumi 名称与相关标识为 Bangumi 方名称；本站仅链接并调用其公开 API，未使用其官方 Logo 作为品牌。

## 5. QISH 资料与文案

- 站内 QISH 资料来自用户提供的 `QISH.github.io-main` 旧站与公开 GitHub 资料：网名 **QISH**、口头禅 **ovo**、喜欢动画 / 漫画 / 游戏 / 音乐，以及旧站的追番表、Rhythm 4K、聊天室、合成大千世与项目页链接。未使用旧站蓝发头像，改用原创 Q 字母圆形标志。
- 没有引入真实姓名、生日、学校、职业、住址、私人邮箱或具体最喜欢的番剧名等未经确认的信息；旧站示例邮箱 `qish@example.com` 未使用。作者卡的「二次元住民 / 业余开发者」「动画宅 · 游戏玩家」只是对已知兴趣的轻量概括，可在 `index.html` 修改。
- 站内介绍文案（关于我三章、看板娘欢迎气泡、番剧架说明、页尾等）是为这个个人博客写的展示文字，不代表官方设定；日志文章已随「删除日志板块」全部移除，不再包含在本站。

## 6. 字体

页面只使用本机已安装字体的 CSS 字体栈（如 Noto Sans SC、Noto Serif SC、Bahnschrift、Arial Black、Cascadia Mono、Consolas、Noto Sans JP、楷体、微软雅黑与通用回退族）；**没有打包、下载或嵌入任何字体文件**，也没有发出字体网络请求。

## 7. 网络、本地存储与隐私

- **初次打开**：不发出外部请求。页面、模型、运行库、48 个背景 WebP、字体与主题都由本站 / 本机提供。用户主动搜索 Bangumi 或已有收藏开始加载封面时，浏览器才会向 `api.bgm.tv` / `lain.bgm.tv` 请求；条目标题链接（`bgm.tv`）只有点击才会打开。
- **黑白主题偏好**：`localStorage["qish-blog-theme"]` 保存 `dark` / `light`；`<head>` 内联脚本首次绘制前恢复。键名沿用上一版。
- **本机番剧架**：`localStorage["qish-bangumi-shelf-v1"]`；可逐条移除或清空；清除浏览器站点数据也会删除。界面始终以黑白显示，封面原图为彩色时由滤镜转灰。
- **用户导入的照片**：IndexedDB 数据库 **`qish-after-school-gallery`**，对象仓库 `photos`，Blob 保存在当前浏览器（库名沿用上一版）。照片不上传、不被其他访客看到、不用于分析 / 广告 / 训练；“界面显示为黑白”仅是 CSS `grayscale(1)` 滤镜，**原图数据保持原色**，不受影响。可逐张删除或清空。
- 照片、本机番剧收藏与主题偏好按浏览器和站点源（协议 + 域名 + 端口）隔离，不跨设备同步。浏览器禁用本地存储时，照片可能只保留在本次会话，页面会提示；本机收藏可能刷新后不保留。
- 没有第三方 iframe、广告、分析脚本或追踪像素。`serve_site.py` 只监听 `127.0.0.1` 用于本地预览；线上 GitHub Pages 按其政策处理常规访问日志，Bangumi 按其政策处理 API 请求；站点自身不收集访客数据，不上传访客本地收藏或照片。

## 8. 商用 / 公开传播提醒

若要把本站或其中素材用于公开传播、直播、游戏、虚拟主播、商业宣传等，请先确认：

1. 用户提供的 36 页漫画及其裁切分镜（`assets/manga-wall/`）的著作权与使用许可范围；本项目只按用户指示用于此处拼贴，不授予任何新许可；
2. 原始角色插画与 Live2D 模型素材的版权归属及授权；
3. Live2D Cubism Core / SDK 的许可与署名要求；
4. Bangumi 番剧标题、封面与资料的使用边界；
5. 「梓」看板娘命名、页面文案与黑白界面设计是否符合你的使用场景。

以上提示不构成法律意见；具体以各权利人许可条款为准。
