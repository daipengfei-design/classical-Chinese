import { Controller, Post, Body, Param, Sse, MessageEvent, Res } from '@nestjs/common';
import { AiService } from './ai.service';
import { from, map, Observable } from 'rxjs';
import type { Response } from 'express';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('translate/:poemId')
  async translate(@Param('poemId') poemId: string) {
    const translation = await this.aiService.generateTranslation(poemId);
    return { translation };
  }

  @Sse('translate/stream/:poemId')
  translateStream(@Param('poemId') poemId: string): Observable<MessageEvent> {
    return from(this.aiService.generateTranslationStream(poemId)).pipe(
      map(data => ({ data } as MessageEvent)),
    );
  }

  @Post('appreciate/:poemId')
  async appreciate(@Param('poemId') poemId: string) {
    const appreciation = await this.aiService.generateAppreciation(poemId);
    return { appreciation };
  }

  @Sse('appreciate/stream/:poemId')
  appreciateStream(@Param('poemId') poemId: string): Observable<MessageEvent> {
    return from(this.aiService.generateAppreciationStream(poemId)).pipe(
      map(data => ({ data } as MessageEvent)),
    );
  }

  @Post('chat/:poemId')
  async chat(
    @Param('poemId') poemId: string,
    @Body('message') message: string,
    @Body('history') history: any[],
  ) {
    const reply = await this.aiService.chat(poemId, message, history);
    return { reply };
  }

  @Post('chat/stream/:poemId')
  async chatStream(
    @Param('poemId') poemId: string,
    @Body('message') message: string,
    @Body('history') history: any[],
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const stream = this.aiService.chatStream(poemId, message, history);
    for await (const chunk of stream) {
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    }
    res.end();
  }
}
