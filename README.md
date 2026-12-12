# LikeLog · 赞迹

手动记录抖音点赞的离线优先 PWA。无需账号或后端，不会访问抖音 API。所有数字从 LikeRecord 计算。首页右下角加号可直接开始，右上角「报告」展示趋势、分布和 Top 10。

## Windows 开发

使用 Node.js 24 和 PowerShell。若 npm 不在 PATH，请把 Node 安装目录加入当前终端 PATH。

```powershell
npm.cmd install
npm.cmd run dev
```

访问 http://localhost:5173/LikeLog/ 。Service Worker 仅在生产构建启用。

```powershell
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
npx.cmd playwright install webkit
npm.cmd run e2e
npm.cmd run preview
```

完整浏览器测试还需要本机 Chrome。仅运行 WebKit 可用 `npm.cmd run e2e -- --project=webkit`。测试会自动启动预览服务，请留出 4173 端口。离线测试应在 localhost 或 HTTPS 下进行。

## 结构

- src/main.tsx 管理页面、弹窗、语言和主题
- src/data.ts 定义数据模型、校验、事务、排名和导入导出
- src/charts.tsx 基于 Recharts 展示报告
- src/sw.js 和 vite.config.ts 生成离线缓存和 manifest.json
- src/data.test.ts 和 tests/ 覆盖数据与浏览器交互
- .github/workflows/ 运行 CI 和 Pages 部署

## 数据与隐私

使用本地时区，周一为一周起点。超过两年的趋势按有记录的月份汇总。删除创作者会删除关联记录。导入 v1 JSON 前校验 UUID、时间、数量、链接、重复 ID 和关联，写入使用同一个事务。合并时同 ID 以备份为准，覆盖会替换两张表。CSV 用于分析，不能还原完整数据库。

IndexedDB 不会自动跨设备、站点或浏览器同步。Safari 和主屏幕应用可能使用独立存储。清理数据、移除应用或系统回收空间可能造成丢失。定期在设置里导出 JSON 并妥善保管，备份为明文。头像使用外部链接，会向图片主机请求资源，离线时可回退到昵称首字。

## 发布与安装

在 GitHub Settings → Pages → Build and deployment → Source 选择 GitHub Actions。PR 运行 CI，合并到 main 后 Pages 工作流发布 dist。预期网址为 https://skyleryan96.github.io/LikeLog/ ，请以部署结果为准。更换路径时同步修改 Vite、HTML、图标地址和 SW 导航回退路径。

在 iPhone Safari 中打开部署地址，轻点分享 → 添加到主屏幕 → 添加。首次从主屏幕联网启动并完成缓存，再切换飞行模式重开，验证新增、修改、历史、排行和报告。外部视频、主页和头像需要网络。
