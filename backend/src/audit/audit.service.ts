import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async log(data: {
    action: string;
    module: string;
    details?: any;
    user_id: string;
    ip_address?: string;
  }) {
    const auditLog = this.auditLogRepository.create({
      ...data,
      details: data.details ? JSON.stringify(data.details) : null,
    });
    return this.auditLogRepository.save(auditLog);
  }

  async findAll(page: number = 1, limit: number = 20) {
    const [items, total] = await this.auditLogRepository.findAndCount({
      relations: ['user'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total };
  }
}
