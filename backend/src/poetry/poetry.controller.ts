import { Controller, Get, Query, Param, NotFoundException } from '@nestjs/common';
import { PoetryService } from './poetry.service';
import { SearchPoemDto } from './dto/search-poem.dto';

@Controller('poetry')
export class PoetryController {
  constructor(private readonly poetryService: PoetryService) {}

  /**
   * 搜索诗词接口
   * GET /poetry?keyword=月&page=1
   */
  @Get()
  async findAll(@Query() searchDto: SearchPoemDto) {
    return this.poetryService.findAll(searchDto);
  }

  /**
   * 搜索建议
   * GET /poetry/suggest?keyword=月
   */
  @Get('suggest')
  async suggest(@Query('keyword') keyword: string) {
    return this.poetryService.suggest(keyword);
  }

  /**
   * 获取单首诗详情
   * GET /poetry/:id
   */
  @Get(':id')
  async findOne(@Param('id') id: string) {
    const poem = await this.poetryService.findOne(id);
    if (!poem) {
      throw new NotFoundException(`Poem with ID "${id}" not found`);
    }
    return poem;
  }
}
