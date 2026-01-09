import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class SearchPoemDto {
  @IsOptional()
  @IsString()
  id?: string; // 精确 ID (用于建议项直达)

  @IsOptional()
  @IsString()
  keyword?: string; // 搜索关键词 (标题或内容)

  @IsOptional()
  @IsString()
  author?: string; // 作者

  @IsOptional()
  @IsString()
  dynasty?: string; // 朝代

  @IsOptional()
  @IsString()
  type?: string; // 体裁 (如：五绝、七律、宋词...)

  @IsOptional()
  @IsString()
  mode?: 'normal' | 'flying_flower'; // 搜索模式

  @IsOptional()
  @IsString()
  imagery?: string; // 是否开启意象联动搜索 ('true'/'false')

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;
}
