import { Controller, Get, Post, Delete, Param, UseGuards, Request } from '@nestjs/common';
import { FavoritesService } from './favorites.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('favorites')
@UseGuards(AuthGuard('jwt'))
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post(':poemId')
  addFavorite(@Request() req: any, @Param('poemId') poemId: string) {
    return this.favoritesService.addFavorite(req.user.userId, poemId);
  }

  @Delete(':poemId')
  removeFavorite(@Request() req: any, @Param('poemId') poemId: string) {
    return this.favoritesService.removeFavorite(req.user.userId, poemId);
  }

  @Get()
  getFavorites(@Request() req: any) {
    return this.favoritesService.getFavorites(req.user.userId);
  }

  @Get('check/:poemId')
  checkFavorite(@Request() req: any, @Param('poemId') poemId: string) {
    return this.favoritesService.checkFavorite(req.user.userId, poemId);
  }
}
