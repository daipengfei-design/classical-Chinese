import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '../entities/favorite.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private favoritesRepository: Repository<Favorite>,
  ) {}

  async addFavorite(userId: string, poemId: string): Promise<Favorite> {
    const existing = await this.favoritesRepository.findOneBy({ userId, poemId });
    if (existing) return existing;
    
    const favorite = this.favoritesRepository.create({ userId, poemId });
    return this.favoritesRepository.save(favorite);
  }

  async removeFavorite(userId: string, poemId: string): Promise<void> {
    await this.favoritesRepository.delete({ userId, poemId });
  }

  async getFavorites(userId: string): Promise<Favorite[]> {
    return this.favoritesRepository.find({
      where: { userId },
      relations: ['poem'], // Assuming we want to show poem details
      order: { created_at: 'DESC' },
    });
  }

  async checkFavorite(userId: string, poemId: string): Promise<boolean> {
    const count = await this.favoritesRepository.count({ where: { userId, poemId } });
    return count > 0;
  }
}
