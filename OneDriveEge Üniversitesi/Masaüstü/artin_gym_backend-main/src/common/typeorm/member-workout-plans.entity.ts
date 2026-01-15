import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { ExerciseEntity } from './exercise.entity';
import { WorkoutPeriod } from '../enums/WorkoutPeriod.enum';
import { BaseEntity } from 'src/base/entity/base.entity';
import { TrainerEntity } from './trainer.entity';
import { MemberEntity } from './member.entity';

@Entity({ name: 'member_workout_plans' })
export class MemberWorkoutPlanEntity extends BaseEntity {
  @ManyToOne(() => MemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id' })
  member: MemberEntity;

  @Column({ name: 'member_id', type: 'int' })
  memberId: number;

  @ManyToOne(() => TrainerEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'trainer_id' })
  trainer: TrainerEntity;

  @Column({ name: 'trainer_id', type: 'int' })
  trainerId: number;

  @Column({ name: 'exercise_id', type: 'int' })
  exerciseId: number;

  @ManyToOne(() => ExerciseEntity)
  @JoinColumn({ name: 'exercise_id' })
  exercise: ExerciseEntity;

  @Column()
  sets: number; // Kaç set?

  @Column()
  reps: number; // Kaç tekrar?

  @Column({ type: 'enum', enum: WorkoutPeriod, default: WorkoutPeriod.WEEKLY })
  period: WorkoutPeriod;

  @Column({ type: 'date', nullable: true })
  assignedDate: Date;
}
