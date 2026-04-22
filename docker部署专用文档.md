# Classical Chinese Docker 部署专用文档

本档介绍如何使用 Docker 和 Docker Compose 快速一键部署 Classical Chinese 项目。

## 1. 环境要求

- **Docker**: 20.10.x 或更高版本
- **Docker Compose**: 2.x 或更高版本

---

## 2. 快速开始

### 2.1 克隆项目
```bash
git clone <repository_url>
cd Classical-Chinese
```

### 2.2 配置环境变量
在项目根目录下创建 `.env` 文件（或修改已有的 `.env`），配置相关密钥：
```env
# 数据库配置
DB_USER=root
DB_PASSWORD=123456
DB_NAME=classical_chinese

# JWT 配置
JWT_SECRET=your_super_secret_key

# AI 配置 (可选)
AI_API_KEY=your_api_key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-3.5-turbo
```

### 2.3 准备 Elasticsearch 插件
由于 Docker 镜像中不包含第三方插件，你需要手动准备插件：
1. 在项目根目录创建 `elasticsearch/plugins` 文件夹。
2. 将 `analysis-ik` 和 `analysis-pinyin` 的内容分别放入 `elasticsearch/plugins/ik` 和 `elasticsearch/plugins/pinyin`。
   > 详细步骤请参考 `ES安装与配置指南.md`。

### 2.4 启动服务
使用 Docker Compose 一键启动所有服务：
```bash
docker-compose up -d
```
该命令将启动以下容器：
- `cc-mysql`: 数据库服务 (映射端口 3307)
- `cc-redis`: 缓存服务 (映射端口 6380)
- `cc-elasticsearch`: 搜索服务 (映射端口 9201)
- `cc-backend`: 后端 API 服务 (映射端口 3001)
- `cc-frontend`: 前端 Web 服务 (映射端口 8080)

---

## 3. 服务验证

启动后，可以通过以下地址访问：
- **前端页面**: `http://localhost:8080`
- **后端 API**: `http://localhost:3001`
- **Elasticsearch**: `http://localhost:9201`

---

## 4. 常用操作命令

### 4.1 查看运行状态
```bash
docker-compose ps
```

### 4.2 查看服务日志
```bash
# 查看所有服务日志
docker-compose logs -f

# 查看后端日志
docker-compose logs -f backend
```

### 4.3 数据库迁移与数据同步
容器启动后，后端会自动运行数据库迁移。如果需要手动同步数据到 ES：
```bash
docker-compose exec backend npm run sync:es
```

### 4.4 停止与删除容器
```bash
# 停止容器
docker-compose stop

# 停止并删除容器（保留数据卷）
docker-compose down

# 停止并删除容器及所有数据（慎用！）
docker-compose down -v
```

---

## 5. 数据持久化

Docker Compose 已配置数据持久化：
- **MySQL 数据**: 存储在 `mysql_data` 卷中。
- **Elasticsearch 数据**: 存储在 `es_data` 卷中。
- **初始化脚本**: `database/` 目录下的 `.sql` 文件会在数据库首次创建时自动执行。

---

## 6. 常见问题 (FAQ)

1. **容器启动失败**: 检查内存是否充足，尤其是 Elasticsearch，默认分配了 512MB 内存。
2. **ES 插件报错**: 确保挂载到 `plugins` 目录下的插件版本与 `docker-compose.yml` 中的 ES 版本（8.19.3）一致。
3. **无法连接数据库**: 确保 `.env` 中的 `DB_PASSWORD` 与 `docker-compose.yml` 中的设置一致。
