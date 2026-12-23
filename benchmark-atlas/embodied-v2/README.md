# Out of View · 同步观测版

[浏览器实拍 HTML 总结](report.html) · [双视角 Gallery](../gallery.html) · [实拍截图 PDF](evidence/gallery-screenshots.pdf) · [20 页论文图版](evidence/dual-view-task-plates.pdf) · [逐关验证报告](VALIDATION.md)

[相机审计](CAMERA-AUDIT.md) 和 [交互审计](INTERACTION-AUDIT.md) 对照 v1 的源代码与归档回放。v2 复用原有三维布景与动力学，增加分任务的高层路线、可执行前提、第一人称相机和图像策略接口。每关的 MP4、执行轨迹和证书可从 HTML 总结打开。原始图版及实验数据保存在上一级 evidence 目录。

## 观测与动作

[动作配置](routes.js) 记录逐关观察位、准备位、选路和终点以及光学特写的位置。两个眼睛读取同一份 [runner 动作与姿态记录](episode.js)。Full 采用全景加固定特写；传送带和球道增加服务镜头。Limited 的光心在身体原点上方 1.03 米，方向随身体姿态插值。火灾的视野为 99°，其他为 75°。Presentation 独立支持拖动和缩放。[相机实现与视觉策略接口](sensors.js)

v2 使用受控时间，每个动力学 tick 对应 1 秒。普通 v1 任务的展示时标是每 tick 半秒。相机与时间轴回看不推进仿真；研究者可看 4 Hz 插值帧，策略只能在动作边界看到分配给它的图像。真实时间推理、自由行走和任意姿态抓取均属当前协议以外的能力。火灾宏沿原生网格步进；其他任务使用高层路径和任务约束，清洁采用整个穿越区间的保守通道占用判定，接球采用轨道到达窗口与接收杯终点匹配。

## 复现

在 benchmark-atlas 中运行 npm run test:embodied、npm run validate:embodied、npm run capture:embodied、npm run visual:embodied 和 npm run build。导出媒体使用 tools/publish.py（Pillow，FFMPEG 环境变量指定支持 libx264 的编码器）。tools/report.py 汇总证书，tools/gallery-shots.mjs 打开全部关卡截图，tools/screenshot-report.py 与 tools/print-shots.mjs 生成实拍 HTML 与 PDF。图片与浏览器验证使用本机 Chromium 和 SwiftShader。保存的[测试日志](evidence/logs/)包括各阶段回归、浏览器截图与编码检查。完整冻结数据未在本版上重新认证。
