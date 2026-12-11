---
name: sky-scene-editing
description: 修改天空工坊的 WebGL 视口、场景与玩家镜头、天空罩、效果边界、极光、星空、渲染参数或预设。涉及 Forge 产物时同时阅读 forge-sky-export。
---

# 编辑天空场景

| 入口 | 职责 |
| --- | --- |
| [`dist/editor.js`](../../../dist/editor.js) | 面板控件、预设、浏览器存储、镜头输入与视口模式 |
| [`dist/scene.js`](../../../dist/scene.js) | `SkyScene.normalize`、相机坐标、天空罩与星空、视锥和范围线 |
| [`dist/aurora.js`](../../../dist/aurora.js) | 极光 GLSL、参数绑定及 `SkyAurora.bounds` |
| [`dist/index.html`](../../../dist/index.html)、[`dist/styles.css`](../../../dist/styles.css) | 视口和设置界面的结构与样式 |

- 更新天空参数时，先检查 `SkyScene.defaults`、`ranges` 和 `normalize`，再联动控件、预设及消费方。保留旧本地设置的读取行为，尤其是 `low`、`high` 到渐变端点的兼容。星场分布由种子决定。
- 玩家镜头以场景原点为眼点，编辑器镜头有独立的位置和方向。镜头状态、参照山脊、天空线框和范围线属于编辑器显示。镜头转向与范围几何共用方位约定：北 0°、东 90°、南 180°。极光范围随当前 shader 的组数、跨度与高度参数变化。
- `SkyAurora.fragment()` 的 WebGL 预览使用 uniforms，传入场景设置时生成 Forge 导出用常量。调整共享 GLSL 时同时检查这两种生成路径。
- 对改过的 JavaScript 跑 `node --check`。在 WebGL 2 浏览器中打开编辑器，验证相关图层、切换视角、参数联动与暂停时的重绘。操作说明见 [README](../../../README.md#编辑天空)。
