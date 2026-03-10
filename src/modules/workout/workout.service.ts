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
    const startDate = new Date();

    // Bitiş tarihini hesapla (Şu anki tarihe seçilen ayı ekler)
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + dto.durationMonths);

    const exerciseItem = this.planRepo.create({
      ...dto,
      startDate: startDate,
      endDate: endDate,
    });

    return await this.planRepo.save(exerciseItem);
  }

  async getMemberActiveWorkouts(memberId: number) {
    const today = new Date();

    return await this.planRepo
      .createQueryBuilder('plan')
      .innerJoinAndSelect('plan.exercise', 'exercise')
      .innerJoinAndSelect('exercise.category', 'category')
      // Sadece bitiş tarihi BUGÜNDEN İLERİDE olanları getirir (Süresi bitenler listede görünmez)
      .where('plan.memberId = :memberId', { memberId })
      .andWhere('plan.endDate >= :today', { today })
      .select([
        'plan.id',
        'plan.sets',
        'plan.reps',
        'plan.durationMonths',
        'plan.startDate',
        'plan.endDate',
        'exercise.id',
        'exercise.name',
        'category.id',
        'category.name',
      ])
      // Bitiş tarihine göre sırala (Önce bitecekler en üstte)
      .orderBy('plan.endDate', 'ASC')
      .getMany();
  }
}
