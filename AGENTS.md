# 天空工坊

本项目是面向 Minecraft 1.20.1、Forge 47.x 和 Java 17 的离线天空编辑器。`dist/` 是当前直接维护的源码，入口为 [`dist/index.html`](dist/index.html)。使用方法和 Forge 接入步骤见 [`README.md`](README.md)。

## 文档索引

| 文档 | 职责 |
| --- | --- |
| [架构规范](document/rule/program/架构规范.md) | 模块边界、场景数据契约、WebGL 与 Forge 的联动要求 |
| [天空功能实现任务书](doc/天空功能实现任务书.md) | 功能交付阶段、待实现事项与验收标准 |

模块边界、场景结构或导出链路变更时，同步更新架构规范。

## 项目技能

| 技能 | 何时使用 |
| --- | --- |
| [`sky-scene-editing`](.agents/skills/sky-scene-editing/SKILL.md) | 修改场景与玩家镜头、视口辅助线、极光、星空、天空配色或预设 |
| [`forge-sky-export`](.agents/skills/forge-sky-export/SKILL.md) | 修改 Java 导出、维度绑定，或新增 JSON、资源包和模组工程等导出格式 |

改动同时涉及 WebGL 预览和 Forge 产物时，读取两项技能。索引只登记用途，路径、兼容性和验证方法由对应技能维护。用户操作或接入步骤变化时更新 README。提交消息沿用 `[type](scope): message`。
