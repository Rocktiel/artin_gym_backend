import { Module } from '@nestjs/common';
import { WorkoutService } from './workout.service';
import { WorkoutController } from './workout.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  ExerciseEntity,
  MemberWorkoutPlanEntity,
  WorkoutCategoryEntity,
} from 'src/common/typeorm';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkoutCategoryEntity,
      ExerciseEntity,
      MemberWorkoutPlanEntity,
    ]),
  ],
  providers: [WorkoutService, RolesGuard, JwtAuthGuard],
  controllers: [WorkoutController],
})
export class WorkoutModule {}
