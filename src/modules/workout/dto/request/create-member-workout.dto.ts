import { IsInt, Min, IsIn } from 'class-validator';

export class CreateMemberWorkoutDto {
  @IsInt()
  @Min(1)
  memberId: number;

  @IsInt()
  @Min(1)
  exerciseId: number;

  @IsInt()
  @Min(1)
  sets: number;

  @IsInt()
  @Min(1)
  reps: number;

  // Sadece 1, 2 veya 3 değerlerini kabul eder.
  @IsInt()
  @IsIn([1, 2, 3], { message: 'Süre sadece 1, 2 veya 3 ay olabilir.' })
  durationMonths: number;
}
