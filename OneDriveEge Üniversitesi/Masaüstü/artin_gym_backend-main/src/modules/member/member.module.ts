import { Module } from '@nestjs/common';
import { MemberService } from './member.service';
import { MemberController } from './member.controller';
import {
  EntryEntity,
  MemberEntity,
  PhysicalDataHistoryEntity,
} from 'src/common/typeorm';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MemberGateway } from './gateway/member.gateway';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MemberEntity,
      EntryEntity,
      PhysicalDataHistoryEntity,
    ]),
  ],
  providers: [MemberService, MemberGateway, RolesGuard, JwtAuthGuard],
  controllers: [MemberController],
  exports: [MemberGateway],
})
export class MemberModule {}
