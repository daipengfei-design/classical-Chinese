-- 创建数据库
CREATE DATABASE IF NOT EXISTS classical_chinese DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE classical_chinese;

-- 1. 作者表 (Authors Table)
CREATE TABLE IF NOT EXISTS authors (
    id VARCHAR(100) PRIMARY KEY COMMENT '作者唯一标识(UUID)',
    name VARCHAR(100) NOT NULL COMMENT '作者姓名',
    intro TEXT COMMENT '作者简介',
    dynasty VARCHAR(20) COMMENT '朝代'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. 作品表 (Poems Table)
CREATE TABLE IF NOT EXISTS poems (
    id VARCHAR(100) PRIMARY KEY COMMENT '作品唯一标识(UUID)',
    title VARCHAR(500) NOT NULL COMMENT '标题',
    title_s VARCHAR(500) COMMENT '标题简体',
    author VARCHAR(200) NOT NULL COMMENT '作者姓名',
    author_s VARCHAR(200) COMMENT '作者姓名简体',
    paragraphs JSON NOT NULL COMMENT '内容',
    paragraphs_s JSON COMMENT '内容简体',
    strains JSON COMMENT '平仄',
    rhythmic VARCHAR(200) COMMENT '词牌名/曲牌名',
    dynasty VARCHAR(20) COMMENT '朝代',
    type VARCHAR(20) COMMENT '作品类型(poetry/ci/yuanqu/etc)',
    
    -- 搜索辅助字段
    pinyin_title VARCHAR(500) COMMENT '标题拼音',
    pinyin_author VARCHAR(200) COMMENT '作者拼音',
    initials_title VARCHAR(200) COMMENT '标题首字母',
    initials_author VARCHAR(100) COMMENT '作者首字母',
    
    -- 沉浸式阅读字段
    notes JSON COMMENT '注释',
    translation JSON COMMENT '译文',
    appreciation TEXT COMMENT '赏析',
    audio_url VARCHAR(500) COMMENT '音频链接',
    tags JSON COMMENT '标签',
    
    -- 生成列 (Generated Columns) - 用于全文检索
    content_search TEXT AS (CAST(paragraphs AS CHAR)) STORED COMMENT '正文全文检索(繁)',
    content_search_s TEXT AS (CAST(paragraphs_s AS CHAR)) STORED COMMENT '正文全文检索(简)'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. 用户表 (Users Table)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY COMMENT '用户ID(UUID)',
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    password VARCHAR(255) COMMENT '密码',
    email VARCHAR(100) COMMENT '邮箱',
    avatar VARCHAR(255) COMMENT '头像URL',
    role ENUM('user', 'admin', 'editor', 'operator') DEFAULT 'user' COMMENT '角色',
    status ENUM('active', 'disabled') DEFAULT 'active' COMMENT '状态',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. 收藏表 (Favorites Table)
CREATE TABLE IF NOT EXISTS favorites (
    id VARCHAR(36) PRIMARY KEY COMMENT '收藏ID(UUID)',
    userId VARCHAR(36) NOT NULL COMMENT '用户ID',
    poemId VARCHAR(100) NOT NULL COMMENT '作品ID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '收藏时间',
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (poemId) REFERENCES poems(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. 笔记表 (Notes Table)
CREATE TABLE IF NOT EXISTS notes (
    id VARCHAR(36) PRIMARY KEY COMMENT '笔记ID(UUID)',
    userId VARCHAR(36) NOT NULL COMMENT '用户ID',
    poemId VARCHAR(100) NOT NULL COMMENT '作品ID',
    content TEXT NOT NULL COMMENT '笔记内容',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (poemId) REFERENCES poems(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. 审计日志表 (Audit Logs Table)
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(36) PRIMARY KEY COMMENT '日志ID(UUID)',
    action VARCHAR(50) NOT NULL COMMENT '操作类型',
    module VARCHAR(50) NOT NULL COMMENT '模块',
    details TEXT COMMENT '操作详情(JSON)',
    ip_address VARCHAR(45) COMMENT 'IP地址',
    user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 索引优化
CREATE INDEX idx_author_name ON authors(name);
CREATE INDEX idx_poem_title ON poems(title);
CREATE INDEX idx_poem_author ON poems(author);
CREATE INDEX idx_poem_author_s ON poems(author_s);
CREATE INDEX idx_poem_dynasty ON poems(dynasty);
CREATE INDEX idx_poem_type ON poems(type);
CREATE INDEX idx_poem_pinyin_title ON poems(pinyin_title);
CREATE INDEX idx_poem_pinyin_author ON poems(pinyin_author);

-- 全文检索索引 (MySQL 8.0+ ngram)
ALTER TABLE poems ADD FULLTEXT INDEX ftx_title_author (title, author) WITH PARSER ngram;
ALTER TABLE poems ADD FULLTEXT INDEX ftx_content (content_search) WITH PARSER ngram;
ALTER TABLE poems ADD FULLTEXT INDEX ftx_content_s (content_search_s) WITH PARSER ngram;
