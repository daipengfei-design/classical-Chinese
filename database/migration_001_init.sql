-- Migration: 001_init
-- Description: Initialize authors and poems tables

CREATE DATABASE IF NOT EXISTS classical_chinese DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE classical_chinese;

CREATE TABLE IF NOT EXISTS authors (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    intro TEXT,
    dynasty VARCHAR(20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS poems (
    id VARCHAR(100) PRIMARY KEY,
    title VARCHAR(500),
    author VARCHAR(200),
    paragraphs JSON,
    strains JSON,
    rhythmic VARCHAR(200),
    dynasty VARCHAR(20),
    type VARCHAR(20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX idx_author_name ON authors(name);
CREATE INDEX idx_poem_title ON poems(title);
CREATE INDEX idx_poem_author ON poems(author);
