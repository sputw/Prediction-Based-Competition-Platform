import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ContestsService } from './contests.service';

@Controller('contests')
export class ContestsController {
  constructor(private readonly contestsService: ContestsService) {}

  @Get()
  list(@Query('category') category?: string, @Query('status') status?: string) {
    return this.contestsService.list(category, status);
  }

  @Get(':slug')
  async getBySlug(@Param('slug') slug: string) {
    const contest = await this.contestsService.findBySlug(slug);
    if (!contest) throw new NotFoundException('Contest not found');
    return contest;
  }
}
