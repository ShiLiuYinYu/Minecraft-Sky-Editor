---
name: forge-sky-export
description: 修改天空工坊的 Forge Java 导出、shader 资源、维度 effects 绑定，或新增 JSON、资源包 ZIP、模组工程等天空交付格式。也用于核对 PasterDream 的染梦天空接入方式。
---

# 导出和接入 Forge 天空

- [`dist/export.js`](../../../dist/export.js) 的 `SkyExport.validate` 检查导出标识，`SkyExport.generate` 读取归一化后的场景参数。导出预览、复制和下载走 [`dist/editor.js`](../../../dist/editor.js) 的同一条路径。
- 单文件 Java 面向 Forge 47.x 和 Java 17。检查客户端的 `RegisterDimensionSpecialEffectsEvent`／`RegisterShadersEvent`、shader 资源 ID 和目标维度类型里的 `effects` 是否一致。完整接入路径见 [README](../../../README.md#接入-forge)。
- 新增格式时，复用 [`SkyScene.normalize`](../../../dist/scene.js) 的参数语义。区分可重新打开的工程 JSON 与运行时数据。可保存的 JSON 应约定格式版本和兼容策略。运行时资源位置与读取端保持一致。维度绑定和发布用标识由导出目标提供。
- 涉及 PasterDream 时，参考其 `document/rule/program/架构规范.md` 的「染梦天空」及 `src/main/java/com/pasterdream/pasterdreammod/client/DyedreamSkyRenderer.java`。染梦使用 `AFTER_SKY` 叠加，保留原版日月。本项目的单文件 Java 使用 `DimensionSpecialEffects.renderSky` 替换天空。接入前按目标维度确认预期策略。
- 在浏览器中用默认值、有效自定义标识和无效标识检查导出。手头有适用的 Forge 工程时，用 Java 17 编译生成结果，并将浏览器验证与 Forge 验证分别记录。
