# Atlas 52 · 目标机器渲染版

只拷贝 atlas52-local.zip，在可写目录执行 python3 atlas52-local.zip。需要 Python 3.10+、Node.js 20+、建议预留 3 GiB。包内已有 Three.js 场景代码、Playwright 驱动、实验参数、验证摘要与运行器。无需解压或运行 npm。首次若缺少 Chromium Headless Shell，会自动下载匹配版本。Linux 需有运行 Chromium 所需系统库。无图形桌面也可使用。

先渲染并逐张核对验收版 SHA-256，随后按提示输入新平台的 HTTPS API Base、模型 ID 和密钥。输入密钥后才启动付费请求。图片缓存在同目录 .atlas52-*，不要删除。相同目录重复命令会复用校验通过的场景并续跑。不要在同一目录并发启动。跨系统的字体和图形库可能导致像素或编码差异，校验不一致会停止以免混用实验版本。

只验收不请求模型可执行 python3 atlas52-local.zip --check。只测 01 在命令后追加 --only01，也可使用 --scenes 01,36。52 个 L2 场景共 1,872 次预测，第一轮每题 5 张 PNG，第三轮含历史最多 15 张。支持兼容 OpenAI 的多图 chat/completions 和 responses。完成后回传 results-full-*.zip 即可，无需回传图片。源机使用同版 python3 atlas52-local.zip --rescore 回传文件路径 复算。当前为 Full v2.4，旧版 atlas52-full.zip 仍为历史归档，不用于本版复算。
