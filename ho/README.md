# ============================================================
# 教师 AI 分身 - 本地部署实现项目
# ============================================================

本项目的目标是在本地部署一套完整的教师 AI 分身系统，让教师能够：

1. **创建自己的 AI 分身** - 上传教案和资料，训练专属智能体
2. **发布为 API 服务** - 通过标准 OpenAI 兼容 API 调用
3. **对接互动课堂** - 与 OpenMAIC 项目集成，提供真实教学体验

---

## 项目结构

```
ho/
├── docker/                    # Hermes Agent Docker 部署配置
│   ├── docker-compose.yaml    # Docker Compose 编排文件
│   └── .env.example           # 环境变量模板
│
├── config/                    # 配置模板
│   ├── hermes-agent/          # Hermes Agent 配置
│   │   ├── config.yaml        # Agent 运行时配置
│   │   └── teacher-profile.md # 教师角色描述模板
│   ├── teacher-x/             # Teacher-X API 配置
│   │   └── database.sql       # 数据库表结构
│   └── openmaic/              # OpenMAIC 配置
│       └── .env.local.example # 环境变量配置
│
├── scripts/                   # 自动化脚本
│   ├── deploy-hermes.bat      # Windows: 一键部署 Hermes
│   ├── deploy-hermes.sh       # Linux/Mac: 一键部署 Hermes
│   ├── deploy-all.bat         # Windows: 完整部署流程
│   ├── check-env.bat          # Windows: 环境检查
│   └── test-integration.ps1   # PowerShell: API 集成测试
│
├── adapter/                   # Teacher-X ↔ OpenMAIC API 适配层
│   ├── src/
│   │   ├── types.ts           # 所有 TypeScript 类型定义
│   │   ├── client.ts          # Hermes API 客户端封装
│   │   ├── adapter.ts         # 课堂上下文适配器
│   │   ├── errors.ts          # 错误处理与中文提示
│   │   ├── index.ts           # 模块入口
│   │   ├── test.ts            # 集成测试脚本
│   │   └── mock-server.ts     # Mock API 服务器（离线测试）
│   ├── package.json
│   └── tsconfig.json
│
├── docs/                      # 文档
│   └── implementation-guide.md # 实施指南
│
└── README.md                  # 本文件
```

---

## 快速开始

### 前提条件

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)（Windows/Mac）
- [Node.js 18+](https://nodejs.org/)
- 一个 [DeepSeek](https://platform.deepseek.com/) 或 OpenAI API Key

### 第一步：部署 Hermes Agent

```bash
# Windows
cd ho\scripts
deploy-hermes.bat
```

```bash
# Linux/Mac
cd ho/scripts
chmod +x deploy-hermes.sh
./deploy-hermes.sh
```

服务启动后：
- API 服务: http://localhost:8642
- Dashboard: http://localhost:9119

### 第二步：配置教师智能体

1. 打开 http://localhost:9119
2. 创建智能体
3. 将 `config/hermes-agent/teacher-profile.md` 的内容填入角色描述
4. 上传教学资料到知识库

### 第三步：发布 API

1. 在 Dashboard 中生成 API Key
2. 保存 key 到安全位置

### 第四步：测试 API 连接

```bash
cd ho/scripts
./test-integration.ps1
```

### 第五步：使用 Mock 服务器离线测试适配器

```bash
cd ho/adapter
npm install
npx tsx src/mock-server.ts &   # 启动 Mock Hermes
npx tsx src/test.ts             # 运行测试
```

### 第六步：配置 OpenMAIC

1. 将 `config/openmaic/.env.local.example` 复制到 OpenMAIC 根目录
2. 重命名为 `.env.local`
3. 填入 API Key 等配置
4. 将 `adapter/` 中的代码集成到 OpenMAIC 后端

---

## 系统架构

```
┌─────────────────┐     ┌───────────────────┐     ┌──────────────────┐
│  教师上传资料    │ ──→ │  Hermes Agent     │ ──→ │  教师专属 API    │
│  教案/试题/诊断  │     │  知识蒸馏/技能学习 │     │  OpenAI 兼容接口 │
└─────────────────┘     └───────────────────┘     └────────┬─────────┘
                                                            │
                                                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    Teacher-X 适配层 (ho/adapter)              │
│   · 上下文构建    · 流式支持    · 错误处理    · 动作解析     │
└──────────────────────────────────────────────────────────────┘
                                                            │
                                                            ▼
┌─────────────────┐     ┌───────────────────┐     ┌──────────────────┐
│  OpenMAIC 前端   │ ←── │  导演组调度引擎    │ ←── │  大模型池       │
│  互动课堂/课件   │     │  多角色同台/对话流 │     │  DeepSeek/OpenAI│
└─────────────────┘     └───────────────────┘     └──────────────────┘
```

---

## 端口分配

| 服务 | 端口 | 说明 |
|------|------|------|
| Hermes API | 8642 | OpenAI 兼容 API |
| Hermes Dashboard | 9119 | Web 管理界面 |
| OpenMAIC | 3001 | 互动课堂（避免与 3000 冲突） |
| PostgreSQL | 5432 | 数据库（可选） |

---

## 常见问题

### Hermes 容器启动后立即退出

```bash
docker logs hermes-agent
```
常见原因：`.env` 文件缺失或 API Key 无效。

### 无法连接 Hermes API

```bash
# 检查容器状态
docker ps | grep hermes-agent

# 检查日志
docker logs hermes-agent --tail 50
```

### API Key 在哪里获取？

1. 确保 Hermes Agent 已启动并正常运行
2. 打开 http://localhost:9119
3. 进入智能体 → API 管理 → 生成 API Key

---

## 相关链接

- [Hermes Agent 官方文档](https://hermes-agent.nousresearch.com/docs/)
- [OpenMAIC GitHub](https://github.com/THU-MAIC/OpenMAIC)
- [DeepSeek 平台](https://platform.deepseek.com/)
