import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findOne(username: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ username });
  }

  async findOneById(id: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ id });
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({
      order: { created_at: 'DESC' }
    });
  }

  async update(id: string, updateData: Partial<User>): Promise<User | null> {
    await this.usersRepository.update(id, updateData);
    return this.findOneById(id);
  }

  async count(): Promise<number> {
    return this.usersRepository.count();
  }

  async create(user: Partial<User>): Promise<User> {
    // 检查用户名是否已存在
    if (user.username) {
      const existingUser = await this.findOne(user.username);
      if (existingUser) {
        throw new ConflictException('用户名已存在');
      }
    }

    const salt = await bcrypt.genSalt();
    if (user.password) {
      user.password = await bcrypt.hash(user.password, salt);
    }
    const newUser = this.usersRepository.create(user);
    return this.usersRepository.save(newUser);
  }
}
