import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Delete, 
  Body, 
  Param, 
  UseGuards, 
  Query,
  Req
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UsersService } from '../users/users.service';
import { PoetryService } from '../poetry/poetry.service';
import { AdminService } from './admin.service';
import { AuditService } from '../audit/audit.service';
import { SearchPoemDto } from '../poetry/dto/search-poem.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(
    private readonly usersService: UsersService,
    private readonly poetryService: PoetryService,
    private readonly adminService: AdminService,
    private readonly auditService: AuditService,
  ) {}

  // --- 仪表盘统计 ---
  @Get('stats')
  async getStats() {
    const userCount = await this.usersService.count();
    const poemCount = await this.poetryService.count();
    return {
      users: userCount,
      poems: poemCount,
      lastUpdated: new Date()
    };
  }

  // --- 用户管理 ---
  @Get('users')
  async getAllUsers() {
    return this.usersService.findAll();
  }

  @Post('users')
  async createUser(@Body() userData: any, @Req() req: any) {
    const user = await this.usersService.create(userData);
    await this.auditService.log({
      action: 'CREATE',
      module: 'USER',
      details: { username: userData.username, role: userData.role },
      user_id: req.user.id,
      ip_address: req.ip || req.connection.remoteAddress,
    });
    return user;
  }

  @Put('users/:id')
  async updateUser(@Param('id') id: string, @Body() updateData: any, @Req() req: any) {
    const user = await this.usersService.update(id, updateData);
    await this.auditService.log({
      action: 'UPDATE',
      module: 'USER',
      details: { id, ...updateData },
      user_id: req.user.id,
      ip_address: req.ip || req.connection.remoteAddress,
    });
    return user;
  }

  // --- 诗词管理 ---
  @Get('poems')
  async searchPoems(@Query() searchDto: SearchPoemDto) {
    return this.poetryService.findAll(searchDto);
  }

  @Post('poems')
  async createPoem(@Body() poemData: any, @Req() req: any) {
    const poem = await this.poetryService.create(poemData);
    await this.auditService.log({
      action: 'CREATE',
      module: 'POETRY',
      details: { title: poemData.title, author: poemData.author },
      user_id: req.user.id,
      ip_address: req.ip || req.connection.remoteAddress,
    });
    return poem;
  }

  @Put('poems/:id')
  async updatePoem(@Param('id') id: string, @Body() updateData: any, @Req() req: any) {
    const poem = await this.poetryService.update(id, updateData);
    await this.auditService.log({
      action: 'UPDATE',
      module: 'POETRY',
      details: { id, title: updateData.title },
      user_id: req.user.id,
      ip_address: req.ip || req.connection.remoteAddress,
    });
    return poem;
  }

  @Delete('poems/:id')
  async deletePoem(@Param('id') id: string, @Req() req: any) {
    const result = await this.poetryService.delete(id);
    await this.auditService.log({
      action: 'DELETE',
      module: 'POETRY',
      details: { id },
      user_id: req.user.id,
      ip_address: req.ip || req.connection.remoteAddress,
    });
    return result;
  }

  // --- 系统管理 ---
  @Post('system/sync-es')
  async syncES(@Req() req: any) {
    const userId = req.user.id;
    const ip = req.ip || req.connection.remoteAddress;
    return this.adminService.reindexAll(userId, ip);
  }

  @Post('system/clear-cache')
  async clearCache(@Req() req: any) {
    const userId = req.user.id;
    const ip = req.ip || req.connection.remoteAddress;
    return this.adminService.clearAllCache(userId, ip);
  }

  @Get('system/audit-logs')
  async getAuditLogs(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.adminService.getAuditLogs(Number(page), Number(limit));
  }
}
