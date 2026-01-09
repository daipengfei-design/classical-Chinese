import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { User } from './user.entity';
import { Poem } from './poem.entity';

@Entity('favorites')
@Index(['userId'])
@Index(['poemId'])
export class Favorite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column()
  poemId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @ManyToOne(() => Poem)
  @JoinColumn({ name: 'poemId' })
  poem: Poem;

  @CreateDateColumn()
  created_at: Date;
}
