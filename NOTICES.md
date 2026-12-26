# 第三方组件与素材说明

本目录是一个以用户提供的夜眸 Yoru Live2D 模型为核心的角色展示网站，可在本地运行，也可部署在静态托管服务上。除下列第三方组件与用户提供的美术/模型素材外，本网站的页面结构、双主题视觉系统、图片分区、交互动效与原创文案均为本项目制作。

## 1. 运行库

| 组件 | 版本 | 站点内位置 | 许可 / 说明 |
| --- | --- | --- | --- |
| **Live2D Cubism Core for Web** | 5.1.0（05.01.0000） | `vendor/live2dcubismcore.min.js` | © Live2D Inc. 专有软件。此处仅作为本地 Live2D 模型运行的 SDK 内核使用，受 **Live2D Cubism SDK Release License** 约束。不得把该文件单独提取、修改或用于未获授权的商业产品；对外发布或商用前请自行确认适用的 SDK 许可等级与署名要求。 |
| **PixiJS** | 6.5.10 | `vendor/pixi.min.js` | MIT License · https://github.com/pixijs/pixijs |
| **pixi-live2d-display** | 0.4.0（Cubism 4 browser build） | `vendor/pixi-live2d-display-cubism4.min.js` | MIT License · https://github.com/guansss/pixi-live2d-display |

`vendor/` 中文件内容与用户提供的原始 Live2D 交付包一致，未作修改。各项目的版权归原作者所有，许可文本以其上游仓库 / 发行包为准。

## 2. 角色美术与模型

- `model/` 内的 `.moc3`、`.model3.json`、`.cdi3.json`、4 段 `.motion3.json` 及 `SingleEye.4096/texture_00…03.png` 均来自用户指定的 **`SingleEye_Yoru_Live2D/SingleEye_Yoru`** 交付包，未重新绘制、重新绑定或替换。
- `assets/figure-original.webp`、`assets/sketch-smile.webp`、`assets/sketch-think.webp` 由上述交付包 `source/reference.jpg` 原设定参考图裁切而来；只用于本网站的角色档案与观察手记展示。
- `assets/og-cover.jpg` 与 `screenshots/` 为本站运行画面的截图/裁切；其中相册预览内的三张彩色照片是测试阶段程序生成的抽象示例图，不在站点中预置，也不代表任何真实用户照片。
- 原始参考图、由它派生的角色立绘、分层与 Live2D 模型的权利仍属于原权利人。本项目不对这些美术/模型素材授予任何新许可。
- “夜眸 / Yoru”是原模型交付中的展示名；“夜行观测所 / NOCTURNAL OBSERVATORY”、页面旁白、观察手记文案、档案栏目、双主题视觉设计与图片分区是为展示站组织的创意包装，不代表官方设定、官方命名或授权声明。

## 3. 字体

页面只使用本机已安装字体的 CSS 字体栈（如 Noto Serif SC、Noto Sans SC、微软雅黑、宋体、Georgia、Consolas、楷体等）并在缺失时回退到通用字体族；**没有打包、下载或嵌入任何字体文件**，也没有发出字体网络请求。

## 4. 网络、本地存储与隐私

- 页面运行时不请求任何外部 CDN、字体、图片、统计或广告脚本；Live2D 模型、运行库、手稿和界面资源全部由本站自己提供。
- **背景主题偏好**：使用 `localStorage` 的 `yoru-theme` 键保存 `"dark"` 或 `"light"`，仅用于记住纯黑 / 纯白背景选择。
- **用户导入的照片**：通过浏览器 IndexedDB（数据库名 `yoru-observatory-gallery`，对象仓库 `photos`）以 Blob 形式保存在**当前浏览器本地**。照片不会上传到服务器，不会被其他访客看到，也不用于分析、广告或训练。
- 用户可在图片分区逐张删除或“清空相册”；清除浏览器站点数据也会移除这些照片。照片与主题偏好按浏览器和站点来源（协议 + 域名 + 端口）隔离，不跨设备或跨域名同步。
- 没有第三方 iframe、广告、分析脚本或追踪像素。`serve_site.py` 只监听本机回环地址 `127.0.0.1`，仅用于本地预览。
- 本网站部署在 GitHub Pages 时，托管服务提供方会按其自身隐私政策处理常规服务器访问日志；站点自身的代码不收集访客数据，也不上传用户导入的照片。

## 5. 商用提醒

若要把本站或其中的模型用于直播、游戏、虚拟主播、商业宣传或对外发布，请先确认：

1. 原始角色插画、参考图与由它派生的模型素材的版权归属及商用授权；
2. Live2D Cubism Core / SDK 在当前使用场景下的许可与署名要求；
3. 页面中的角色命名、文案、双主题界面、相册功能与二次创作是否已取得相应授权。

以上提示不构成法律意见；具体以各权利人的许可条款为准。
