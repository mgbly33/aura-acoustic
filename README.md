# AURA — 智能声学硬件品牌旗舰站与 3D 定制预约平台

> 对标 Bang & Olufsen / Apple 硬件官网水准的全栈声学品牌旗舰站、实时 PBR 3D 硬件定制工坊、Web Audio 实时听感实验室与品牌运营后台。

## 系统架构

```text
projects/aura-acoustic/
├── apps/
│   ├── web/                # React 19 + Vite + Tailwind CSS + Framer Motion + GSAP + Three.js (R3F/drei) + i18next
│   │   ├── src/components/ # Navbar, Footer, AcousticWaveCanvas, AcousticLab (Web Audio), ThreeHardwareScene
│   │   ├── src/pages/      # HomePage, StudioPage (/studio), TrackOrderPage (/track), AdminLoginPage, AdminDashboardPage
│   │   └── src/i18n/       # 中/EN 全站双语字典
│   └── api/                # Node.js 22 + TypeScript + Fastify 5 + Prisma 6 + Zod + JWT + Swagger/OpenAPI + Vitest
│       ├── prisma/         # 6 张核心业务表 + 完整种子数据 (seed.ts)
│       ├── src/routes/     # 公开接口 + JWT 管理员接口
│       ├── src/services/   # 产品目录、服务端防篡改计价、分享码还原、预订履约、数据分析与 CMS
│       └── tests/          # 10 项核心 API 集成测试 (Vitest)
├── docker-compose.yml      # PostgreSQL + API + Web (Nginx) 一键生产编排
└── .env.example            # 环境变量模板（SQLite / PostgreSQL 无缝切换）
```

## 本地一键启动

```bash
cd projects/aura-acoustic

# 1. 安装依赖（根目录 + apps/api + apps/web）
npm run install:all

# 2. 同步数据库结构并写入种子数据
npm run db:setup

# 3. 并行启动后端 (4000) 与前端 (5173)
npm run dev
```

启动后访问：
- **品牌旗舰官网**：`http://localhost:5173`
- **3D 定制工坊**：`http://localhost:5173/studio`（支持 `?code=AUR-7K9P` 还原预置方案）
- **订单排产追踪**：`http://localhost:5173/track`
- **品牌运营后台**：`http://localhost:5173/admin`
- **Swagger/OpenAPI 交互文档**：`http://localhost:4000/api/docs`

## 演示账号与快捷体验

- **运营后台管理员账号**：`admin@aura-audio.com` / `AuraAdmin2026!`（登录页提供「一键填入演示管理员账号」按钮）
- **演示追踪订单号**：`RES-20261127-001` / `demo@aura-audio.com`（查单页提供「一键填入演示订单号」按钮）
- **预设分享配置码**：`AUR-7K9P`、`AUR-3M2X`、`AUR-9V4Q`、`AUR-5R8T`、`AUR-2C6N`

## 工程校验与测试

```bash
# 全栈 TypeScript 类型检查
npm run typecheck

# 后端 Vitest 集成测试（10 项核心用例）
npm run test

# 全栈生产构建
npm run build
```

## Docker 一键生产部署

```bash
docker compose up --build -d
```
访问 `http://localhost:8080`（Nginx 自动反代 `/api` 到后端容器）。
