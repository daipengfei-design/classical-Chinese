import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Note } from '../entities/note.entity';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(Note)
    private notesRepository: Repository<Note>,
  ) {}

  async createOrUpdateNote(userId: string, poemId: string, content: string): Promise<Note> {
    let note = await this.notesRepository.findOneBy({ userId, poemId });
    if (note) {
      note.content = content;
    } else {
      note = this.notesRepository.create({ userId, poemId, content });
    }
    return this.notesRepository.save(note);
  }

  async getNote(userId: string, poemId: string): Promise<Note | null> {
    return this.notesRepository.findOneBy({ userId, poemId });
  }

  async getUserNotes(userId: string): Promise<Note[]> {
    return this.notesRepository.find({
      where: { userId },
      relations: ['poem'],
      order: { updated_at: 'DESC' },
    });
  }
}
