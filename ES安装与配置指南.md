# Elasticsearch (ES) Windows 本地安装与配置指南

本指南将指导你如何在 Windows 环境下安装并配置 Elasticsearch，以支持 Classical Chinese 项目的高性能搜索（包括中文分词和拼音搜索）。

## 1. 环境准备
- **Java 环境**：Elasticsearch 8.x 自带了 JDK，通常不需要额外安装。
- **内存建议**：本地开发建议分配至少 2GB 内存给 ES。

---

## 2. 下载与安装

### 2.1 下载 Elasticsearch
1. 前往 [Elasticsearch 官网下载页面](https://www.elastic.co/cn/downloads/elasticsearch)。
2. 选择 **Windows** 版本下载（`.zip` 格式）。
3. 将下载的压缩包解压到不含空格和中文的路径（例如：`D:\Environment\elasticsearch-8.x.x`）。

### 2.2 配置基础设置
编辑 `config/elasticsearch.yml` 文件：
```yaml
# 允许跨域（用于前端工具连接）
http.cors.enabled: true
http.cors.allow-origin: "*"

# 本地开发建议关闭安全验证（仅限开发环境）
xpack.security.enabled: false
xpack.security.enrollment.enabled: false
xpack.security.http.ssl.enabled: false
xpack.security.transport.ssl.enabled: false

# 节点名称
node.name: node-1
discovery.type: single-node
```

---

## 3. 安装核心插件 (关键步骤)

为了支持古诗词的中文搜索和拼音搜索，必须安装以下两个插件。

### 3.1 IK 中文分词插件
1. 前往 [analysis-ik GitHub Release](https://github.com/medcl/elasticsearch-analysis-ik/releases)。
2. 下载与你的 ES 版本 **完全一致** 的版本（例如 8.12.0）。
3. 在 ES 根目录下的 `plugins` 文件夹中创建 `ik` 目录。
4. 将解压后的所有内容放入 `plugins/ik` 目录中。

### 3.2 Pinyin 拼音插件
1. 前往 [analysis-pinyin GitHub Release](https://github.com/medcl/elasticsearch-analysis-pinyin/releases)。
2. 下载与你的 ES 版本 **完全一致** 的版本。
3. 在 ES 根目录下的 `plugins` 文件夹中创建 `pinyin` 目录。
4. 将解压后的所有内容放入 `plugins/pinyin` 目录中。

---

## 4. 启动与验证

### 4.1 启动服务
进入 ES 根目录下的 `bin` 文件夹，双击运行 `elasticsearch.bat`。

### 4.2 验证启动
打开浏览器访问：`http://localhost:9200`
如果看到包含 `"tagline": "You Know, for Search"` 的 JSON 返回，说明 ES 启动成功。

### 4.3 验证插件
在浏览器或 Postman 中发送请求：
`GET http://localhost:9200/_cat/plugins?v`
确保能看到 `analysis-ik` 和 `analysis-pinyin`。

---

## 5. 项目集成配置

1. 确保 `.env` 文件中的配置正确：
   ```env
   ELASTICSEARCH_NODE=http://localhost:9200
   ELASTICSEARCH_INDEX=classical_chinese_poems
   ```

2. 运行数据同步脚本：
   在 `backend` 目录下执行：
   ```bash
   npm run sync:es
   ```
   该脚本会自动创建索引映射（Mapping）并同步所有 MySQL 数据到 ES。

---

## 6. 常见问题 (Troubleshooting)
- **闪退**：检查 `logs/elasticsearch.log`，通常是由于插件版本不匹配或内存分配不足（可在 `config/jvm.options` 中调整 `-Xms2g -Xmx2g`）。
- **插件无法识别**：确保插件目录名（ik, pinyin）下直接就是 `.jar` 文件，而不是又套了一层文件夹。
