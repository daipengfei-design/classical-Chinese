import { Entity, Column, PrimaryColumn, Index } from 'typeorm';

/**
 * 作品实体 (Poem Entity)
 * 对应数据库表: poems
 */
@Entity('poems')
@Index(['author'])
@Index(['author_s'])
@Index(['dynasty'])
@Index(['type'])
@Index(['pinyin_title'])
@Index(['initials_title'])
@Index(['pinyin_author'])
@Index(['initials_author'])
export class Poem {
  @PrimaryColumn({ length: 100 })
  id: string;

  @Column({ length: 500 })
  title: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  title_s: string | null;

  @Column({ length: 200 })
  author: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  author_s: string | null;

  @Column({ type: 'json' })
  paragraphs: string[];

  @Column({ type: 'json', nullable: true })
  paragraphs_s: string[] | null;

  @Column({ type: 'json', nullable: true })
  strains: string[];

  @Column({ length: 200, nullable: true })
  rhythmic: string;

  @Column({ length: 20, nullable: true })
  dynasty: string;

  @Column({ length: 20, nullable: true })
  type: string;

  /**
   * 标题拼音 (用于搜索)
   */
  @Column({ length: 500, nullable: true })
  pinyin_title: string;

  /**
   * 作者拼音 (用于搜索)
   */
  @Column({ length: 200, nullable: true })
  pinyin_author: string;

  /**
   * 标题首字母 (用于搜索)
   */
  @Column({ length: 200, nullable: true })
  initials_title: string;

  /**
   * 作者首字母 (用于搜索)
   */
  @Column({ length: 100, nullable: true })
  initials_author: string;

  // --- 新增字段 (迭代二：沉浸式阅读) ---

  /**
   * 逐字/逐句注释
   * 结构: [{ "key": "生僻字", "value": "注音/解释", "index": [行, 列] }]
   */
  @Column({ type: 'json', nullable: true })
  notes: any;

  /**
   * 全文或分段译文
   * 结构: ["译文段落1", "译文段落2"] 或 { "source": "翻译出处", "content": [...] }
   */
  @Column({ type: 'json', nullable: true })
  translation: any;

  /**
   * 赏析
   */
  @Column({ type: 'text', nullable: true })
  appreciation: string;

  /**
   * 音频链接 (朗诵)
   */
  @Column({ length: 500, nullable: true })
  audio_url: string;

  /**
   * 标签 (如：春天, 悲伤, 必背古诗)
   */
  @Column({ type: 'json', nullable: true })
  tags: string[];

  /**
   * 用于搜索的正文 (繁体)
   */
  @Column({ type: 'text', insert: false, update: false })
  content_search: string;

  /**
   * 用于搜索的正文 (简体)
   */
  @Column({ type: 'text', insert: false, update: false, nullable: true })
  content_search_s: string | null;
}
