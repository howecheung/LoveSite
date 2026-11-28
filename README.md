# LoveSite 情侣小站

一套自托管的双人情侣站点：在一起的日子、恋爱日记、相册、纪念日、清单、留言板、小游戏（联机五子棋）……数据完全在你自己的服务器上。

> 界面采用 Plan A「小岛」视觉：奶油纸面、森绿/玫瑰双主题、桌面侧栏 + 右栏、移动端胶囊底栏。界面为纯代码自绘，依赖全部为开源许可（见文末）。

## 功能一览

| 模块 | 说明 |
|---|---|
| 天数卡 | 在一起第 N 天 · 秒级计时 · 签名句 |
| 恋爱日记 | 双人发帖、心情标签、私密标记、点赞评论 |
| 时光相册 | 相册 + 照片流 + 灯箱浏览 + 手机直传（EXIF 拍摄地） |
| 纪念日 / 倒计时 | 公历农历、每年重复、临近提醒 |
| 爱情清单 | 想一起做的事，完成打勾 |
| 留言板 | 每日祝福流 |
| 小游戏 · 五子棋 | **跨设备实时联机**：4 位房号建房/加入、带色棋谱、悔棋只退发起方一颗、断线续战、终局特效、同屏离线模式、胜率战绩 |
| 小游戏 · 糖果四子棋 | 7×6 重力落子、四连即胜，联机底座同上（房号/悔棋/续战/特效/战绩） |
| 小游戏 · 情侣飞行棋 | S 型 24 格 + 40 条内置情侣任务卡 + 奖励/陷阱格；联机 + 同屏双模式 |
| 首页布局 | 「更多 → 小岛设计」调整首页概览/快捷开始/今日待办的顺序与显隐；功能卡片支持排序、改名改图标、删减和自定义链接，双端实时同步 |
| 双主题配色 | 玫瑰奶油 / 森绿 × 浅色 / 深色（token 体系，localStorage 记忆） |
| PWA | 添加到主屏幕，全屏无浏览器框 |

## 设计原型

[`原型/小岛设计预览.html`](原型/小岛设计预览.html) 是 Plan A 的独立单文件设计预览，不依赖后端、不参与 `app/` 构建。正式站 UI 以 `app/src/plana/` 为准。

## 技术栈

- 前端：React 19 + Vite + TypeScript + Plan A 自研界面 + [Motion](https://motion.dev) (MIT) + [Phosphor Icons](https://phosphoricons.com) (MIT)
- 后端：[PocketBase](https://pocketbase.io) 单文件（账号、数据、文件、实时订阅、管理面板）
- 地图：默认 [Leaflet](https://leafletjs.com) + OpenStreetMap（BSD-2 / ODbL）；配置 `VITE_AMAP_KEY` 后改用高德 JS API（商业服务，需遵守高德条款）
- 字体：Nunito + Noto Sans SC（SIL OFL）

## 快速开始

```bash
# 1. 构建前端
cd app && npm install && npm run build   # 产物在 app/dist

# 2. 启动 PocketBase（pb_hooks/ 与 pb_migrations/ 都要和可执行文件同级）
#    Windows:     mkdir ..\pb_public; Copy-Item -Recurse dist\* ..\pb_public\
#    macOS/Linux: mkdir -p ../pb_public && cp -r dist/* ../pb_public/
./pocketbase serve :8094
```

> **部署目录别拷错**：如果直接运行仓库里的 `.pb/pocketbase.exe`，PocketBase 默认读取的是 `.pb/pb_public`，不是仓库根目录的 `pb_public`。构建后请执行：
>
> ```bash
> mkdir -p .pb/pb_public && cp -r app/dist/* .pb/pb_public/
> grep "const V" .pb/pb_public/sw.js   # 确认版本已更新
> ```
>
> 如果启动时用了 `--publicDir`，以实际路径为准。

首次打开 `http://<主机>:8094/_/` 建超管账号，再在管理面板的 `members` 集合里**手动添加两个成员账号**（该集合已禁用自助注册）。用户名和密码请自己设置，仓库不内置可用账号；不要使用 `123` 这类示例口令。PocketBase 的密码字段服务端仍允许 1 位，但正式部署请用强口令。
数据表由 `pb_migrations/` 自动创建（`members/diaries/albums/moments/wishes/messages/checkins/gmk/c4/fly/bkcfg` 等）。

> **私密口令锁需要安全上下文**：口令哈希走浏览器 WebCrypto，只有 `https` 或 `localhost` 可用；用 `http://局域网IP:8094` 打开时无法设置/解锁，页面会明确提示。

> **pb_hooks 必须带上**：`pb_hooks/` 提供 `/api/ai/backup/*`（完整备份 + WebDAV 上传）。
> PocketBase 默认只到**可执行文件同级目录**找 `pb_hooks`，放到别处要加 `--hooksDir 路径`。
> 缺了它备份页会提示「备份接口不可用」，其余功能不受影响。
> WebDAV 口令存在 `bkcfg` 集合里（登录成员可读，页面不回显）。站点仅供两人使用；如需更严，请把 `webdavPass` 挪进 hooks 的私有配置。

### 备份

| 方式 | 内容 | 用法 |
| --- | --- | --- |
| 页面「立即备份」 | 整个 `pb_data`（数据库 + 上传文件）打成 PocketBase 备份 zip | 更多 → 数据备份 → 立即备份；勾了「备份后自动上传」会同时推 WebDAV |
| 计划任务 | 同上，走官方 `/api/backups` | `PB_ADMIN_EMAIL=... PB_ADMIN_PASS=... DAV_URL=... node scripts/backup-webdav.mjs` |
| 手工 | 直接拷 `pb_data/` 目录 | 停机后复制，最省事 |

> 自动备份没有做进 PocketBase 的 cron：0.40 的 JSVM 里 `createBackup` 必须传 request context，cron 里没有（传 null 会 panic），所以定时任务交给系统计划任务跑上面的脚本更稳。
>
> 备份文件名固定为 `lovesite-backup-YYYYMMDD-HHmmss.zip`（本地时间）；早期生成的 `ai-YYYYMMDD-HHmmss.zip` 仍能被识别和清理。
>
> PocketBase 面板「Backups」不填名字时生成的 `pb_backup_*.zip` 也会出现在页面列表里、可以直接删除（这些通常是面板手工备份或外部工具留下的残留）。脚本上传 WebDAV 成功后默认会删掉 PB 侧的中间文件，想留本地副本就加 `PB_KEEP_LOCAL=1`。


## 目录结构

```
app/            前端（src/App.tsx 主壳 · pages/modals/shared 拆分 · Gomoku/Connect4/Flying 三款游戏 · Footprint 足迹地图 · core.ts · 主题 CSS）
app/public/     PWA（sw.js / manifest / icons / emoji 字体）
pb_hooks/       PocketBase 自定义接口（备份 + WebDAV 上传），必须与可执行文件同级
pb_migrations/  PocketBase 迁移（集合字段与权限）
scripts/schema/ 集合字段迁移脚本（可重放）
scripts/smoke.mjs 接口自检（见下）
scripts/backup-webdav.mjs 完整备份 + 上传 WebDAV（可挂计划任务）
tests/          双浏览器 E2E（CDP）：房号加入、悔棋、终局特效回归
docs/           PocketBase 官方更新日志存档
```

## 自检

```bash
PB_URL=http://127.0.0.1:8094 SMOKE_USER_1=你的账号 SMOKE_USER_2=对方账号 SMOKE_PASS=你的密码 node scripts/smoke.mjs
```

跑 49 项接口检查：认证、读写权限负例、点赞计数、相册追加、三款游戏建房→落子→判胜→战绩→删局、改密兜底。运行前**必须设置 `SMOKE_PASS`**，其余按自己的环境覆盖：

| 变量 | 默认 |
|---|---|
| `PB_URL` | `http://127.0.0.1:8094` |
| `SMOKE_USER_1` / `SMOKE_USER_2` | `zwh` / `mm`（建议显式设置） |
| `SMOKE_PASS` | **必填**，自己成员的密码 |
| `SMOKE_ADMIN_EMAIL` / `SMOKE_ADMIN_PASS` | 空（不配置则跳过改密兜底） |

前端类型检查与构建：`cd app && npm run typecheck && npm run build`（tsconfig 已开启 `noUnusedLocals` / `noUnusedParameters`）。

## 发版

一条命令提升版本并构建，**不需要手改 `sw.js` 或页面里的版本号**：

```bash
cd app && npm run release      # npm version patch + typecheck + vite build
```

- `vite.config.ts` 把 `package.json` 的 version 注入前端（`__APP_VERSION__`，更多页底部与导出 JSON 的 `v` 字段都用它）
- 同时把 `sw.js` 里的 `__SW_VERSION__` 替换成 `版本-构建时间戳`（如 `0.0.4-20261124160812`），每次构建都不同 → 客户端升级后旧缓存自动清掉
- 构建完把 `app/dist/*` 覆盖到 PocketBase 的 `pb_public/` 即完成部署（无后端迁移时）

随后打 tag 与发布：

```bash
cd ..
V=$(node -p "require('./app/package.json').version")
git add -A && git commit -m "release: v$V"
git tag "v$V" && git push origin main --tags
gh release create "v$V" --target main --title "v$V" --notes-file .release-notes.md
```

## 第三方许可

Motion、Phosphor Icons、PocketBase 均为 MIT；Leaflet 为 BSD-2-Clause；OpenStreetMap 数据为 ODbL；高德 JS API 为商业服务（仅在选择高德底图时使用）；字体为 SIL OFL；PWA 图标构图元素来自 Microsoft Fluent Emoji（MIT）。本仓库代码以 MIT 授权发布。
