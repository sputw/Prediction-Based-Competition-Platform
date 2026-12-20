import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUserId } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { CreateContestDto } from './dto/create-contest.dto';
import { VerifyResultDto } from './dto/verify-result.dto';
import { ListOutboxEventsDto } from './dto/list-outbox-events.dto';
import { AdminService } from './admin.service';

@Controller('admin')
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('outbox/events')
  listOutboxEvents(@Query() query: ListOutboxEventsDto) {
    return this.adminService.listOutboxEvents(query);
  }

  @Post('outbox/events/:id/replay')
  replayOutboxEvent(@CurrentUserId() actorUserId: string, @Param('id', new ParseUUIDPipe()) eventId: string) {
    return this.adminService.replayDeadLetter(actorUserId, eventId);
  }

  @Post('contests')
  createContest(@CurrentUserId() actorUserId: string, @Body() dto: CreateContestDto) {
    return this.adminService.createContest(actorUserId, dto);
  }

  @Post('contests/:id/result/verify')
  verifyResult(
    @CurrentUserId() actorUserId: string,
    @Param('id') contestId: string,
    @Body() dto: VerifyResultDto,
  ) {
    return this.adminService.verifyResult(actorUserId, contestId, dto.result);
  }
}
