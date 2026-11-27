# AURA — 智能声学硬件品牌旗舰站与 3D 定制预约平台

## 独立项目目录隔离硬约束（最高优先级）
- 本项目的所有源码、依赖（`node_modules`）、数据库文件、环境变量、测试与部署脚本 **100% 严格限定在 `projects/aura-acoustic/` 内创建与执行**。
- 严禁在当前父目录散落任何文件，严禁读取、修改或删除同级其他项目文件夹与规划文档。

## 架构与技术栈硬约束
- 前后端分离目录结构：
  - `apps/web`：React 19 + TypeScript + Vite + Tailwind CSS + Framer Motion + GSAP + Three.js (`@react-three/fiber` & `@react-three/drei`) + React Router + Zod + `i18next`（中/EN 双语）。
  - `apps/api`：Node.js 22 + TypeScript + Fastify + Prisma + Zod + JWT + Swagger/OpenAPI + Vitest。
- 数据库使用 Prisma，默认配置本地 SQLite 便于零门槛开发，同时保持 Schema 100% 兼容 PostgreSQL（避免 SQLite 专属语法），通过 `DATABASE_URL` 切换。
- 全站支持中英文双语切换（中 / EN），所有可见文案必须通过 i18n 字典管理，不得硬编码零散字符串。
- 所有表单和后端接口必须使用 Zod 校验，返回统一 JSON 响应结构 `{ success: boolean, data?: T, error?: { code: string, message: string } }`。

## 视觉与体验硬约束
- 风格对标 Bang & Olufsen 与 Apple 硬件官网：极致克制、高精度工业设计感、暖石白 `#F5F4F0` 与深炭黑 `#111214` 交替叙事，点缀精密橙红 `#E04F2E`。
- 禁止使用廉价彩虹渐变、默认组件库粗糙表格、或失效的外部图片/3D 模型链接。所有 3D 硬件模型使用 Three.js 程序化精密几何体 + PBR 真实材质 + 本地程序化 `<Lightformer>` 环境光构建，保证离线/弱网 100% 可渲染。
- 每次修改完成后必须运行类型检查（`tsc --noEmit`）和构建验证，确保零 TypeScript 报错。
