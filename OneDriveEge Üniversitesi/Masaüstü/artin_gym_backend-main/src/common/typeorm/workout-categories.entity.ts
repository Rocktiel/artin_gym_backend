import { Column, Entity, OneToMany } from 'typeorm';
import { ExerciseEntity } from './exercise.entity';
import { BaseEntity } from 'src/base/entity/base.entity';

@Entity({ name: 'workout_categories' })
export class WorkoutCategoryEntity extends BaseEntity {
  @Column()
  name: string; // "Göğüs", "Bacak"

  @OneToMany(() => ExerciseEntity, (exercise) => exercise.category)
  exercises: ExerciseEntity[];
}
