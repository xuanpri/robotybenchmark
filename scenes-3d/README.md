# 视野之外 · 三维回放

直接用支持 WebGL 2 的浏览器打开 [preview.html](preview.html)。场景、解码器和 Three.js 都已内嵌，无需服务器。播放到提问时刻会自动暂停，继续播放可看后续。切换视角保留时间。全知画面中的青色箭头标出第一人称相机的位置和朝向。

## 场景来源与改动

三张地图来自同一份 [Three.js 官方仓库](https://github.com/mrdoob/three.js/tree/ef8cc6431ec0caea30aa9326dcf5d55d83f77391/examples/models/gltf) 的稀疏克隆。使用 Three.js WebGLRenderer、GLTFLoader 和原模型材质。第一人称相机垂直视场角 75°，由深度缓冲处理可见性。全知相机与第一人称相机共享同一场景和时间函数。路径为预先编排的回放，没有自由导航。

| 地图 | 上游内容与适配 | 提问 |
|---|---|---|
| [Littlest Tokyo](https://sketchfab.com/models/94b24a60dc1b48248de50bf087c0f042) · Glen Fox · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 保留原始 10 秒动画，使用 AnimationMixer 采样。沿街转头，建筑遮住电车。以车身包围盒中心判定轨道区段。 | 4.6 秒时已进入另一侧直轨 |
| [Dungeon](https://threejs.org/examples/webgl_performance.html) · Warkarma | 复用原铁闸，复制并调整石柱作为掩体。铁闸以每秒 0.39 个场景单位升起，约定单位为米。玩家横移至柱后再返回。 | 5.5 秒时净空约 2.15 米，超过 1.8 米 |
| [Space Ship Hallway](https://sketchfab.com/3d-models/space-ship-hallway-e97dce00ae5549a8a3795e06bc2cfc96) · yeeyeeman · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 在原走廊增加隔离门、运输舱与泊位。隔离门关闭期间运输舱继续匀速移动。全知视角用裁切平面移除上方结构。 | 6 秒时舱体中心尚未越过泊位远端 |

地牢和飞船的运动由适配层按时间驱动。三个样例用于检查视觉条件和状态变化，未开展模型评测。全知视角和答案均供人工复核，正式盲测时只发送第一人称观察序列。第三方模型沿用各自作者的许可，Three.js 的 MIT 许可见离线页源码。

## 重建与检查

在本目录执行。现有工作区复用相邻 hidden-object-dynamics 的 node_modules，独立检出时可用 npm install 安装。

```sh
sh fetch.sh
npm install
npm run build
npx playwright install chromium
npm test
```

check.mjs 用 Chromium 打开离线页。先验证目标在起始时刻可见，再验证提问前半秒和提问时刻的目标采样点均在视锥内、射线先击中遮挡几何体、目标坐标仍在变化。它还检查视角切换、答案和重置。检查只针对指定采样点，不证明整段轨迹的每一个像素都不可见。截图输出至 /tmp/checkIJ.jpg，其中 I 为场景序号，J 为初始、遮挡、全知三种画面，均从 0 开始。

## 第二批

[Control Suite · 10 个物理任务](control-suite/preview.html) · [模型、验证及重建说明](control-suite/README.md)。与首批 3 个场景分开统计。

## 第三批

[Ravens · 6 个桌面物理任务](ravens/preview.html) · [提取与遮挡验证](ravens/README.md)。三批合计 19 个预测模板。

## 第四批

[MiniWorld · 6 个室内导航场景](indoor/preview.html) · [地图与验证说明](indoor/README.md)。四批合计 25 个预测模板。第二、三批机位更新不重复计数。

## 连续评分样例

[三时刻轨迹预测](forecast/preview.html) · [评分与基线说明](forecast/README.md)。将电车、单摆和碰撞轨迹置于街区、地牢和飞船中，每种机制三组条件。
