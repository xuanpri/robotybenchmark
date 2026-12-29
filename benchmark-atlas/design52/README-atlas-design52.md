# 52 场景设计与异机运行指南

## 先确认包的用途

- atlas52-design.zip 是阅读包。打开 index.html 查看 52 行、筛选 Pilot、展开具体动作。variables52.csv 用 UTF-8 BOM 编码，表格软件导入时将 ID 列指定为文本以保留前导零。variables52.json 用于程序。variables.tsv 是研究者编写的变量定义。plan.csv 每行是计划中的一个预测，历史试验另列于 history.csv，空值和 not_run 代表未测。
- atlas52-transfer.zip 是运行样例包，包含以上材料以及 27、36 的 720 张冻结 PNG、题目、动作解和运行脚本。无需拷贝仓库、密钥、虚拟环境、Node、浏览器或视频。包内程序从原始 PNG 拼接请求，不重新渲染。目录 frozen/27 和 frozen/36 各含 36 个世界，full 为全景，optics 为第一人称。原始程序见仓库 027_visual 和 036_visual。
- 01 是旧观察预测版，尚未将取盘动作和新标准对齐。另有 49 个场景的新版仍待开发。所有 52 个均已有原始 L1、L2。此包不能运行全部 3,744 次，选择 all 将在联网前拒绝。禁止把未测条件填 0、用旧 L2 代替 N3 或沿用旧版筛选的有限视角作为全量结果。当前两场景仅用于迁移试跑和视觉预测，未获新版正式配对认证。
- 原证据、rules 文档内部的相对链接、frozen 中旧 protocol.md 的重建命令都以源仓库为上下文。异机执行仅使用本指南。read-only 设计总表与历史汇总可在不联网时查看。

## 一、上传与离线自检

以下按 Linux Bash、Python 3.10 以上、标准库、可写目录和至少 1 GiB 可用空间编写。将命令里的 USER、HOST、REMOTE 和 LOCAL 换成实际 SSH 用户、主机与路径。使用新目录避免同名结果覆盖。先在本机 benchmark-atlas 目录运行。

```bash
ssh USER@HOST 'mkdir -p REMOTE'
scp atlas52-transfer.zip atlas52-transfer.zip.sha256 USER@HOST:REMOTE/
```

在目标机 REMOTE 目录执行。不要把其他机器生成的结果与运行包混在同一目录解压。

```bash
sha256sum -c atlas52-transfer.zip.sha256
python3 -m zipfile -e atlas52-transfer.zip .
cd design52
python3 -V
python3 run.py check
python3 selftest.py > selftest.log
tail -1 selftest.log
```

预期看到 144 条可组装任务和 Offline fixture passed。check 校验清单、图片、计划、提示词和历史链。selftest 在临时目录用固定假答案验证续跑、配对、摘要篡改拦截，不调用模型，模拟结果不进入正式目录。任一项失败先停止，不跳过校验。sha256sum 校验传输完整性，应从可信机器核对摘要。

## 二、授权后实际运行

默认服务为 https://home.conc.tech:9999 ，请求路径 /v1/responses。模型独立指定，示例沿用 gpt-6.2-sol。仅使用为该服务签发的密钥。脚本不重定向，不使用代理，不读取其他服务的密钥。切换到 DMXAPI 仅在明确另行指定时用 --base https://www.dmxapi.cn/v1，另设新运行 ID 和对应密钥。不同服务、模型、代码版本和场景列表不得共用同一个 ID。核实目标服务的模型可用性、计费、证书与 Responses 兼容性，本次交付没有发起网络探测。

如使用项目的 tech9999 队列，手工启动前在队列所在机检查 python3 -B ~/interview/api-queue/experiment_queue.py status 和 python3 -B ~/interview/api-queue/resume_current.py status。已有相同任务不要并行启动。同一 runs 目录只允许一个写进程。队列程序属于原工作区基础设施，不随样例包拷贝。

下面示例会产生实际 API 费用。未确认预算时只做离线自检。使用单独运行 ID，先发 1 题并检查收据，再原命令去掉 --limit 继续。单独使用 --scenes 27 或 --scenes 36 时每个场景为 72 次。两场共 144 次，分组包括所有 Limited，绝不按得分筛选。不要重复拷贝旧响应到新运行。

```bash
read -rsp 'Host API key: ' ATLAS_API_KEY
echo
export ATLAS_API_KEY
RUN=atlas27_36_run01
python3 run.py run --id "$RUN" --scenes 27,36 --model gpt-6.2-sol --live --limit 1
cat "runs/$RUN/status.json"
python3 run.py run --id "$RUN" --scenes 27,36 --model gpt-6.2-sol --live
unset ATLAS_API_KEY
```

--limit 只计新请求。每次响应原子落盘，重启读取旧记录并复核输入，模拟时钟在 5 秒处冻结。使用同一命令续跑，不并行写同一个 ID。断网时错误记录在 errors.jsonl，超时不保证服务端没有计费，续跑前核对未知请求。退出 75 表示暂时服务失败。对已授权且 tech9999 暂不可用的实验，将相同续跑命令交给原工作区持久队列，先确认队列进程能访问运行目录和已配置的对应主机密钥，不能把密钥写入命令行或队列。若队列在另一台机器，将完整运行目录连同断点迁至队列机并停止远端进程后再入队。

```bash
python3 -B ~/interview/api-queue/experiment_queue.py add "$RUN" --model gpt-6.2-sol --cwd "$PWD" -- "$(command -v python3)" run.py run --id "$RUN" --scenes 27,36 --model gpt-6.2-sol --live
```

退出 2 代表结果未齐。无效回复保存原文，当前链后续不伪造历史，其他链继续。不要自动重抽无效题。若返回模型名与配置不一致，先核实服务端别名。进程异常退出后 audit 可从逐题文件重建表格。原始回包含服务信息，仅在可信机器之间传输，导出前确认没有意外敏感字段。

## 三、保存与拉回

远端在 design52 中执行，新的 shell 须重新设置 RUN。导出也允许未齐批次，但会报告非零状态码。每次导出覆盖本目录同名结果压缩包。预期完整结果有 144 个有效响应、72 个完整配对、0 条缺失与无效。

```bash
RUN=atlas27_36_run01
python3 run.py audit --id "$RUN"
python3 run.py export --id "$RUN"
sha256sum "$RUN-results.zip"
```

将最后一步摘要从可信终端另行保存。本机使用与远端相同的运行包副本，在 design52 中运行。文件名中的 RUN 与目录名必须一致。

```bash
RUN=atlas27_36_run01
scp USER@HOST:REMOTE/design52/$RUN-results.zip .
python3 receive.py "$RUN-results.zip" REMOTE_SHA256
python3 run.py audit --id "$RUN"
cat "runs/$RUN/status.json"
cat "runs/$RUN/summary.csv"
```

receive.py 只接收白名单记录，重算配置及历史摘要和成功判定，不信任传回的汇总表。若本地已有同名目录，改用另一个空目录解压同版传输包，不覆盖既有结果。摘要用于发现版本漂移或文件损坏，不能证明远端推理真实性。供进一步分析时保留原始结果 ZIP、运行包摘要和 RUN。

## 四、结果字段和判读

| 文件 | 内容 |
|---|---|
| config.json、environment.txt | 模型、服务、场景列表、版本、运行 ID、启动时间和平台 |
| 每题 JSON | 任务 ID、请求文本、图像相对路径及摘要、历史、冻结时刻、墙钟耗时、原始回包和使用量。只有文字与图片本身发往模型 |
| trials.csv | view、group、chain、round、pick、start、target、earliest、hit、mae、success、exact、valid、cost_reported 等。时间单位为仿真秒，费用保留服务原单位，未返回则空 |
| status.json | 计划、已有、有效、无效、缺失和完整配对计数。错误日志单列 |
| summary.csv | 按场景与视角、组别、轮次分层，仅统计有效题，命中率与成功率为 0 到 1，mae 为秒 |
| pairs.csv | 同一世界 Full 减 Limited，成功差正值为 Full 占优，时间误差差正值为 Full 更差 |

先核对 coverage，再按 protocol.md 做同题对照和误差归因。27 的目标是优先阀门和开始转阀时刻，36 的目标是左右通道和开始推车时刻。各自 valid 清单含所有允许的较晚动作。第一轮无跨题历史，H1 仅传递同一条链的往题图及模型自身回答。历史记录只供参照，01 为预测任务，未给成功字段。不同模型或新旧版本分开呈现。

## 五、扩成全量前还缺什么

逐关实现总表中的新对象、可见异常、重采样、动作和图像检查，按 protocol.md 完成场景审阅与独立认证。当前 run.py 只支持两个整数答案和固定五帧的 27、36。其他关卡需先添加逐关适配器，显式定义图片时间、公开合法动作、解析器、完整动作重放和多解计分，扩展 select、setup、parse、prepare、process 和测试。多步题必须核验真实成功续步。禁止仅添加编号绕过检查。每批扩充后重新生成 manifest、运行包和自检基线，核实全量 3,744 条、1,872 个视角对、每模型 1,248 条历史链。源仓库重建现有交付物时从 benchmark-atlas/design52 执行 python3 build.py、python3 history.py、python3 verify_history.py、python3 package.py。仅重建原始 Gallery 时才需 Node 及相邻 temporal-gate、MultiRobotStealthArena 等工程，不能把原仓库单目录当作独立渲染环境。
