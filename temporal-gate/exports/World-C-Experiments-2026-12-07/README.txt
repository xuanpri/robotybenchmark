Temporal Gate · World C 实验归档

解压后，用浏览器双击 index.html。页面可离线运行，保留整个文件夹结构。

index.html：4 组设定、12 局结果、动作、到达审计、逐次模型输入和截图查看。
timings.csv：每局的仿真结束时刻、出发时刻、到达审计与 API 累计请求耗时。
frames/：模型实际输入 PNG 按 SHA-256 去重；保留了归档帧索引所需的原图。
replays/：每局一个双视角 GIF，左侧固定第一人称，右侧是研究者全景。
         回放右侧可显示真值和剖面，模型的原始视图请在“逐请求输入”查看。
archive/limited/：原三个受遮挡组实验。
archive/unshielded/：持续可见的全景追加组，沿用 limited 中三次 P-Unknown 的相位。
archive/<批次>/<局>/wire/：实发请求和 HTTP 状态、时间、哈希。请求里的 frames/... 路径从本文件夹根目录解析。
                         原始响应流未打包；已执行的操作和 D/E 审计在每局 result.json。
archive/<批次>/<局>/replay.json：用于生成 GIF 的确定性模拟轨迹。

正式实验的请求总数（含重试）见报告。生成离线报告和 GIF 没有调用模型 API。
