-- 创建数据库
CREATE DATABASE IF NOT EXISTS chinese_poetry DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE chinese_poetry;

-- 作者表
CREATE TABLE IF NOT EXISTS authors (
    id VARCHAR(100) PRIMARY KEY COMMENT '作者唯一标识(UUID)',
    name VARCHAR(100) NOT NULL COMMENT '作者姓名',
    intro TEXT COMMENT '作者简介',
    dynasty VARCHAR(20) COMMENT '朝代'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 诗词表
CREATE TABLE IF NOT EXISTS poems (
    id VARCHAR(100) PRIMARY KEY COMMENT '作品唯一标识(UUID)',
    title VARCHAR(500) COMMENT '标题',
    author VARCHAR(200) COMMENT '作者姓名',
    paragraphs JSON COMMENT '内容',
    strains JSON COMMENT '平仄',
    rhythmic VARCHAR(200) COMMENT '词牌名/曲牌名',
    dynasty VARCHAR(20) COMMENT '朝代',
    type VARCHAR(20) COMMENT '作品类型(poetry/ci/yuanqu/etc)'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 为作者姓名创建索引
CREATE INDEX idx_author_name ON authors(name);
-- 为作品标题创建索引
CREATE INDEX idx_poem_title ON poems(title);
-- 为作品作者创建索引
CREATE INDEX idx_poem_author ON poems(author);
