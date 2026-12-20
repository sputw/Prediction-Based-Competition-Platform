import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { SessionAuthGuard } from '../auth/session-auth.guard';
import { OutboxModule } from '../outbox/outbox.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [AuthModule, OutboxModule],
  controllers: [AdminController],
  providers: [AdminService, SessionAuthGuard, RolesGuard],
})
export class AdminModule {}
