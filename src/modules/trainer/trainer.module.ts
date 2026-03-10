import { Module } from '@nestjs/common';
import { TrainerService } from './trainer.service';
import { TrainerController } from './trainer.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MemberEntity, UserEntity } from 'src/common/typeorm';
import { TrainerEntity } from 'src/common/typeorm/trainer.entity';
import { RolesGuard } from 'src/common/guard/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, TrainerEntity, MemberEntity]),
  ],
  providers: [TrainerService, RolesGuard],
  controllers: [TrainerController],
})
export class TrainerModule {}
