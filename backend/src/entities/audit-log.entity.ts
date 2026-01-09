import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 50 })
  action: string; // 操作类型：CREATE, UPDATE, DELETE, SYNC, CLEAR_CACHE

  @Column({ length: 50 })
  module: string; // 模块：USER, POETRY, SYSTEM

  @Column({ type: 'text', nullable: true })
  details: string | null; // 操作详情 (JSON 字符串)

  @Column({ length: 45, nullable: true })
  ip_address: string; // 操作人 IP

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  user_id: string;

  @CreateDateColumn()
  created_at: Date;
}
