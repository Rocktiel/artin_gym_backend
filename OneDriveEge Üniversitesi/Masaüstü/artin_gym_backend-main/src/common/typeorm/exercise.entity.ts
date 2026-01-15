import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { WorkoutCategoryEntity } from './workout-categories.entity';
import { BaseEntity } from 'src/base/entity/base.entity';

@Entity({ name: 'exercises' })
export class ExerciseEntity extends BaseEntity {
  @Column()
  name: string; // "Bench Press", "Squat"

  @ManyToOne(() => WorkoutCategoryEntity, (cat) => cat.exercises)
  @JoinColumn({ name: 'category_id' })
  category: WorkoutCategoryEntity;

  @Column({ name: 'category_id' })
  categoryId: number;
}
