import { IsEnum, IsInt, Min } from 'class-validator';
import { WorkoutPeriod } from 'src/common/enums/WorkoutPeriod.enum';

export class CreateMemberWorkoutDto {
  @IsInt()
  @Min(1)
  memberId: number;

  @IsInt()
  @Min(1)
  exerciseId: number;

  @IsInt()
  @Min(1)
  trainerId: number;

  @IsInt()
  @Min(1)
  sets: number;

  @IsInt()
  @Min(1)
  reps: number;

  @IsEnum(WorkoutPeriod)
  period: WorkoutPeriod;
}
