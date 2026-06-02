# 教师 AI 分身 - 本地部署实施指南

> 本文档提供从零开始搭建教师 AI 分身系统的完整实施指南。
> 配合 `ho/` 目录下的代码和配置文件使用。

---

## 目录

1. [环境准备](#1-环境准备)
2. [部署 Hermes Agent](#2-部署-hermes-agent)
3. [配置教师智能体](#3-配置教师智能体)
4. [上传教学资料](#4-上传教学资料)
5. [交互学习与纠错](#5-交互学习与纠错)
6. [发布教师 API](#6-发布教师-api)
7. [部署 OpenMAIC](#7-部署-openmaic)
8. [API 对接与集成](#8-api-对接与集成)
9. [测试完整闭环](#9-测试完整闭环)
10. [日常维护](#10-日常维护)

---

## 1. 环境准备

### 1.1 硬件要求

| 配置项 | 最低要求 | 推荐配置 |
|--------|----------|----------|
| 操作系统 | Windows 10 / macOS 12 / Ubuntu 20.04 | Windows 11 |
| CPU | 4 核 | 8 核 |
| 内存 | 8 GB | 16 GB |
| 硬盘 | 20 GB 可用 | 50 GB SSD |

### 1.2 软件要求

| 软件 | 版本要求 | 用途 |
|------|----------|------|
| Docker Desktop | 最新版 | 运行 Hermes Agent |
| Node.js | 18+ | 运行 OpenMAIC |
| npm/yarn | 最新版 | 管理 Node 依赖 |
| Git | 最新版 | 克隆代码 |

### 1.3 获取 API Key

需要至少一个大模型 API Key：

- **DeepSeek**（推荐）：https://platform.deepseek.com/ → 注册 → API Keys → 创建 Key
- **OpenAI**（备选）：https://platform.openai.com/ → API Keys → 创建 Key

> 💡 DeepSeek 国内访问稳定，价格便宜，推荐首选。

---

## 2. 部署 Hermes Agent

### 2.1 启动 Docker Desktop

确保 Docker Desktop 正在运行（任务栏有 Docker 鲸鱼图标）。

### 2.2 一键部署

Windows：
```powershell
cd ho\scripts
.\deploy-hermes.bat
```

Linux/Mac：
```bash
cd ho/scripts
chmod +x deploy-hermes.sh
./deploy-hermes.sh
```

### 2.3 手动部署

```bash
# 进入 docker 目录
cd ho/docker

# 创建数据目录
mkdir -p data

# 运行配置向导（需交互输入 API Key）
docker compose run --rm hermes-agent setup

# 启动服务
docker compose up -d
```

### 2.4 验证部署

```bash
# 检查容器状态
docker ps --filter "name=hermes-agent"

# 查看日志
docker compose -f ho/docker/docker-compose.yaml logs -f
```

访问 http://localhost:9119 查看 Dashboard。

---

## 3. 配置教师智能体

### 3.1 创建智能体

1. 打开 http://localhost:9119
2. 登录 / 注册（首次使用需创建账号）
3. 点击"创建智能体"
4. 填写名称（如"张老师"）

### 3.2 设置角色描述

打开 `ho/config/hermes-agent/teacher-profile.md`，将内容复制到角色描述框中。

### 3.3 配置模型

| 配置项 | 推荐值 |
|--------|--------|
| 模型 | DeepSeek-Chat |
| 温度 | 0.3-0.5 |
| 最大回复 | 2000 tokens |
| 记忆保留 | 永久 |

---

## 4. 上传教学资料

### 4.1 准备资料

支持的格式：PDF、Word（.docx）、PPT（.pptx）、TXT、图片

按学科/章节建立文件夹：
```
教学资料/
├── 二次函数/
│   ├── 二次函数图像性质教案.docx
│   └── 二次函数练习题.pdf
├── 几何/
│   └── 辅助线技巧.docx
└── 考试/
    └── 期中模拟卷.pdf
```

### 4.2 上传到知识库

1. 在 Dashboard 中进入智能体 → 知识库
2. 点击"上传文件"
3. 选择文件（可多选）
4. 等待解析完成

---

## 5. 交互学习与纠错

### 5.1 测试诊断能力

模拟学生提问：
```
学生：我最近二次函数总做错，你能帮我看看吗？
```

### 5.2 纠错操作

如果智能体的回答不符合您的要求：

1. 在对话中找到不满意的回复
2. 点击"纠错"或"修改"
3. 输入您期望的回答
4. 智能体会学习并改进

### 5.3 录制口述

使用 `ho/adapter/src/test.ts` 模拟课堂对话场景，批量测试智能体表现。

---

## 6. 发布教师 API

### 6.1 生成 API Key

1. Dashboard → 智能体 → API 管理
2. 点击"生成 API Key"
3. 复制并保存 Key

### 6.2 测试 API

使用测试脚本：
```powershell
cd ho/scripts
.\test-integration.ps1 -ApiKey "sk-your-key"
```

### 6.3 API 端点

```
聊天: POST http://localhost:8642/v1/chat/completions
模型: GET  http://localhost:8642/v1/models
```

---

## 7. 部署 OpenMAIC

OpenMAIC 代码已克隆到 `myworkmaic/` 目录，按照其文档进行部署。

### 7.1 配置环境变量

复制 `ho/config/openmaic/.env.local.example` 到 OpenMAIC 根目录，重命名为 `.env.local`，修改其中的配置：

| 配置项 | 填写内容 |
|--------|----------|
| PORT | 3001 |
| HERMES_API_BASE_URL | http://localhost:8642/v1 |
| HERMES_API_KEY | 第 6 步生成的 Key |

### 7.2 安装依赖并启动

```bash
cd myworkmaic
npm install
npm run dev
```

访问 http://localhost:3001

---

## 8. API 对接与集成

### 8.1 集成适配器代码

将 `ho/adapter/src/` 目录复制到 OpenMAIC 项目：

```
myworkmaic/lib/server/teacher-x/
├── types.ts
├── client.ts
├── adapter.ts
└── errors.ts
```

### 8.2 使用 Mock 服务器离线测试

```bash
cd ho/adapter
npm install

# 终端 1: 启动 Mock Hermes
npx tsx src/mock-server.ts

# 终端 2: 运行测试
npx tsx src/test.ts
```

---

## 9. 测试完整闭环

### 9.1 教师视角

1. 启动 Hermes: `docker compose -f ho/docker/docker-compose.yaml up -d`
2. 启动 OpenMAIC: `cd myworkmaic && npm run dev`
3. 访问 http://localhost:3001 进入课堂
4. 测试 AI 教师回复

### 9.2 学生视角

1. 获取课堂链接
2. 学生点击链接加入课堂
3. 提问 → AI 教师分身回答

### 9.3 验证清单

- [ ] Hermes Agent 正常运行
- [ ] 智能体已创建并配置角色
- [ ] 教学资料已上传到知识库
- [ ] API Key 已生成并测试通过
- [ ] OpenMAIC 正常运行
- [ ] 教师 API 配置已添加到 OpenMAIC 后台
- [ ] 课堂已绑定教师 API
- [ ] 学生可以正常提问并收到回复

---

## 10. 日常维护

### 启动

```bash
# 启动 Hermes
cd ho/docker && docker compose up -d

# 启动 OpenMAIC
cd myworkmaic && npm run dev
```

### 更新知识库

1. 登录 Hermes Dashboard
2. 进入智能体 → 知识库
3. 上传新资料

### 查看日志

```bash
# Hermes 日志
docker compose -f ho/docker/docker-compose.yaml logs -f

# OpenMAIC 日志
cd myworkmaic && npm run dev
```

### 备份数据

```bash
# 备份 Hermes 数据
cp -r ho/docker/data ho/backups/hermes-data-$(date +%Y%m%d)
```

---

## 附录：故障排查

| 问题 | 原因 | 解决 |
|------|------|------|
| Docker 启动失败 | Docker Desktop 未运行 | 手动启动 Docker Desktop |
| Hermes 无法连接 | API Key 未配置 | 运行 `docker compose run --rm hermes-agent setup` |
| API 返回 401 | API Key 无效 | 在 Dashboard 重新生成 Key |
| 智能体回答不符合预期 | 资料不足或需纠错 | 继续上传资料，进行纠错训练 |
| OpenMAIC 端口冲突 | 3000 被占用 | 使用 3001 端口 |
