import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { NotesService } from './notes.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('notes')
@UseGuards(AuthGuard('jwt'))
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post(':poemId')
  createOrUpdateNote(
    @Request() req: any,
    @Param('poemId') poemId: string,
    @Body('content') content: string,
  ) {
    return this.notesService.createOrUpdateNote(req.user.userId, poemId, content);
  }

  @Get('poem/:poemId')
  getNote(@Request() req: any, @Param('poemId') poemId: string) {
    return this.notesService.getNote(req.user.userId, poemId);
  }

  @Get()
  getUserNotes(@Request() req: any) {
    return this.notesService.getUserNotes(req.user.userId);
  }
}
