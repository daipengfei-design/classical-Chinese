# 古文诗词学习平台

一个现代化的古文诗词学习与欣赏平台，集成 AI 智能翻译、赏析和问答功能。

## ✨ 功能特性

### 🎯 核心功能
- **智能检索**
  - 拼音/首字母搜索
  - 飞花令趣味搜索
  - 高级筛选（朝代、体裁、作者）
  - 自然语言搜索解析
  - AI 意象联动搜索
  - 简繁体兼容搜索

- **沉浸式阅读**
  - 诗词详情展示
  - AI 自动翻译与赏析
  - AI 问答助手（流式显示）
  - 笔记功能
  - 简繁体动态切换

- **用户系统**
  - 用户注册/登录
  - 个人收藏管理
  - 个人笔记管理
  - JWT 身份认证

- **后台管理**
  - 用户管理（角色/状态切换）
  - 诗词管理（CRUD）
  - 系统治理（ES 同步、Redis 缓存清理）
  - 操作审计日志

## 🛠️ 技术栈

### 后端
- **框架**: NestJS 11.x + TypeScript
- **ORM**: TypeORM 0.3.28
- **数据库**: MySQL 8.0
- **搜索引擎**: Elasticsearch 8.19.3 (IK + Pinyin 分词器)
- **缓存**: Redis 7
- **认证**: JWT + Passport
- **AI**: OpenAI SDK (魔搭社区 Qwen2.5)
- **中文处理**: opencc-js, pinyin

### 前端
- **框架**: React 19.x + TypeScript
- **构建**: Vite 6.x
- **UI**: Ant Design 6.x
- **路由**: React Router 7.x
- **状态**: Zustand
- **样式**: Tailwind CSS 4.x
- **HTTP**: Axios

### 基础设施
- **容器化**: Docker + Docker Compose
- **国内镜像**: docker.1ms.run

## 🚀 快速开始

### 方式一：Docker Compose（推荐）

```bash
# 克隆项目
git clone https://github.com/daipengfei-design/classical-Chinese.git
cd classical-Chinese

# 启动所有服务
docker compose up -d

# 访问应用
# 前端: http://localhost:8080
# 后端: http://localhost:3001
```

### 方式二：本地开发

#### 前置要求
- Node.js 18+
- MySQL 8.0
- Redis 7
- Elasticsearch 8.19.3

#### 后端启动

```bash
cd backend

# 安装依赖
npm install

# 配置环境变量（复制 .env.example 为 .env 并修改）
# DB_HOST=localhost
# DB_PORT=3306
# DB_USERNAME=root
# DB_PASSWORD=123456
# DB_DATABASE=classical_chinese
# REDIS_HOST=localhost
# REDIS_PORT=6379
# ELASTICSEARCH_NODE=http://localhost:9200
# JWT_SECRET=your_jwt_secret_key_here

# 启动开发服务器
npm run start:dev
```

#### 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

## 📂 项目结构

```
Classical-Chinese/
├── backend/              # NestJS 后端
│   ├── src/
│   │   ├── admin/       # 后台管理模块
│   │   ├── ai/          # AI 模块（翻译、赏析、聊天）
│   │   ├── auth/        # 认证模块
│   │   ├── entities/    # 数据库实体
│   │   ├── migrations/  # 数据库迁移
│   │   ├── poetry/      # 诗词模块
│   │   └── users/       # 用户模块
│   └── package.json
├── frontend/            # React 前端
│   ├── src/
│   │   ├── pages/       # 页面组件
│   │   ├── api/         # API 客户端
│   │   └── context/     # 上下文管理
│   └── package.json
├── database/            # 数据库初始化脚本
├── docker-compose.yml   # Docker 编排配置
└── README.md
```

## 🗄️ 数据库

项目使用 MySQL 数据库，包含以下核心表：
- `poems`: 诗词表
- `authors`: 作者表
- `users`: 用户表
- `favorites`: 收藏表
- `notes`: 笔记表
- `audit_logs`: 审计日志表

### 数据库初始化

```bash
# 方式一：使用 Docker（自动初始化）
docker compose up -d

# 方式二：手动执行 SQL
mysql -u root -p < database/init.sql
mysql -u root -p classical_chinese < database/seed_test_data.sql
```

## 🔧 环境变量

### 后端环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `DB_HOST` | 数据库主机 | localhost |
| `DB_PORT` | 数据库端口 | 3306 |
| `DB_USERNAME` | 数据库用户名 | root |
| `DB_PASSWORD` | 数据库密码 | 123456 |
| `DB_DATABASE` | 数据库名 | classical_chinese |
| `REDIS_HOST` | Redis 主机 | localhost |
| `REDIS_PORT` | Redis 端口 | 6379 |
| `ELASTICSEARCH_NODE` | ES 节点地址 | http://localhost:9200 |
| `JWT_SECRET` | JWT 密钥 | - |
| `AI_API_KEY` | AI API 密钥 | - |
| `AI_BASE_URL` | AI API 基础地址 | - |
| `AI_MODEL` | AI 模型名称 | - |

## 🤝 贡献指南

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License
