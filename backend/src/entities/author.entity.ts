import { Entity, Column, PrimaryColumn } from 'typeorm';

/**
 * 作者实体 (Author Entity)
 * 对应数据库表: authors
 */
@Entity('authors')
export class Author {
  @PrimaryColumn({ length: 100 })
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  intro: string;

  @Column({ length: 20, nullable: true })
  dynasty: string;
}
