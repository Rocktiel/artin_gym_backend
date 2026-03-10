import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from 'src/base/entity/base.entity';
import { TrainerEntity } from './trainer.entity';
import { MemberEntity } from './member.entity';
import { ExerciseEntity } from './exercise.entity';

@Entity({ name: 'member_workout_plans' })
export class MemberWorkoutPlanEntity extends BaseEntity {
  @ManyToOne(() => MemberEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'member_id' })
  member: MemberEntity;

  @Column({ name: 'member_id', type: 'int' })
  memberId: number;

  @ManyToOne(() => ExerciseEntity)
  @JoinColumn({ name: 'exercise_id' })
  exercise: ExerciseEntity;

  @Column({ name: 'exercise_id', type: 'int' })
  exerciseId: number;

  @Column()
  sets: number;

  @Column()
  reps: number;

  // 1, 2 veya 3 ay
  @Column({ name: 'duration_months', type: 'int' })
  durationMonths: number;

  // Egzersizin başlangıç tarihi
  @Column({ name: 'start_date', type: 'date' })
  startDate: Date;

  // Egzersizin otomatik düşeceği tarih (Örn: 3 ay sonrası)
  @Column({ name: 'end_date', type: 'date' })
  endDate: Date;
}
