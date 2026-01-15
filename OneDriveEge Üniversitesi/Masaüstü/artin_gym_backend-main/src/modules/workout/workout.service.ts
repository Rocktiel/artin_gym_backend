import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CreateMemberWorkoutDto } from './dto/request/create-member-workout.dto';
import { Repository } from 'typeorm';
import {
  ExerciseEntity,
  MemberWorkoutPlanEntity,
  WorkoutCategoryEntity,
} from 'src/common/typeorm';
import { WorkoutPeriod } from 'src/common/enums/WorkoutPeriod.enum';

@Injectable()
export class WorkoutService {
  constructor(
    @InjectRepository(WorkoutCategoryEntity)
    private categoryRepo: Repository<WorkoutCategoryEntity>,
    @InjectRepository(ExerciseEntity)
    private exerciseRepo: Repository<ExerciseEntity>,
    @InjectRepository(MemberWorkoutPlanEntity)
    private planRepo: Repository<MemberWorkoutPlanEntity>,
  ) {}

  // 1. Tüm Kategorileri Getir (Göğüs, Bacak vb.)
  async getCategories() {
    return await this.categoryRepo.find({
      order: { name: 'ASC' },
      select: ['id', 'name'],
    });
  }

  // 2. Seçilen Kategoriye Ait Egzersizleri Getir
  async getExercisesByCategory(categoryId: number) {
    return await this.exerciseRepo.find({
      where: { categoryId },
      order: { name: 'ASC' },
      select: ['id', 'name'],
    });
  }

  // 3. Üyeye Egzersiz Ekle
  async addExerciseToMember(dto: CreateMemberWorkoutDto) {
    const plan = this.planRepo.create({
      ...dto,
      assignedDate: new Date(),
    });
    return await this.planRepo.save(plan);
  }

  async getMemberWorkouts(memberId: number, period: WorkoutPeriod) {
    return await this.planRepo
      .createQueryBuilder('plan')
      // İlişkileri kuruyoruz
      .innerJoinAndSelect('plan.exercise', 'exercise')
      .innerJoinAndSelect('exercise.category', 'category')
      // Filtreleme
      .where('plan.memberId = :memberId', { memberId })
      .andWhere('plan.period = :period', { period })
      // Sadece senin istediğin alanları seçiyoruz
      .select([
        'plan.id',
        'plan.memberId',
        'plan.trainerId',
        'plan.sets',
        'plan.reps',
        'plan.period',
        'plan.assignedDate',
        'exercise.id',
        'exercise.name',
        'category.id',
        'category.name',
      ])
      .orderBy('plan.createdAt', 'DESC')
      .getMany();
  }
}
