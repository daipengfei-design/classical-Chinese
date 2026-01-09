import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Exclude } from 'class-transformer';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 50, unique: true })
  username: string;

  @Column({ nullable: true })
  @Exclude()
  password?: string;

  @Column({ length: 100, nullable: true })
  email?: string;

  @Column({ nullable: true })
  avatar?: string;

  @Column({
    type: 'enum',
    enum: ['user', 'admin', 'editor', 'operator'],
    default: 'user'
  })
  role: string;

  @Column({
    type: 'enum',
    enum: ['active', 'disabled'],
    default: 'active'
  })
  status: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
