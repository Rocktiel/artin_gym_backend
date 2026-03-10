import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrainerEntity } from 'src/common/typeorm/trainer.entity';
import { MemberEntity } from 'src/common/typeorm';

@Injectable()
export class TrainerService {
  constructor(
    @InjectRepository(TrainerEntity)
    private readonly trainerRepository: Repository<TrainerEntity>,
    @InjectRepository(MemberEntity)
    private readonly memberRepository: Repository<MemberEntity>,
  ) {}

  async findAllByTenant(tenantId: string): Promise<TrainerEntity[]> {
    return await this.trainerRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });
  }
  async getTrainerPhoto(trainerId: number) {
    const trainer = await this.trainerRepository.findOne({
      where: { id: trainerId as any },
      select: { id: true, profilePhotoUrl: true } as any,
    });

    if (!trainer) throw new NotFoundException('Trainer bulunamadı');

    return {
      trainerId: trainer.id,
      profilePhotoUrl: trainer.profilePhotoUrl ?? null,
    };
  }

  async updateTrainerPhoto(trainerId: number, profilePhotoUrl?: string) {
    const trainer = await this.trainerRepository.findOne({
      where: { id: trainerId as any },
    });

    if (!trainer) throw new NotFoundException('Trainer bulunamadı');

    const cleaned = profilePhotoUrl?.trim();
    trainer.profilePhotoUrl =
      cleaned && cleaned.length > 0 ? cleaned : undefined;

    const saved = await this.trainerRepository.save(trainer);

    return {
      trainerId: saved.id,
      profilePhotoUrl: saved.profilePhotoUrl ?? null,
    };
  }

  // 1. Aktif eğitmenleri listeler
  async getActiveTrainers(tenantId: string): Promise<TrainerEntity[]> {
    return await this.trainerRepository.find({
      where: {
        tenantId,
        status: 'active',
      },
      select: ['id', 'firstName', 'lastName', 'phoneNumber'],
      order: { firstName: 'ASC' },
    });
  }

  // Eğitmene ait üyeleri listeler
  async getMembersByTrainerUserId(userId: string): Promise<MemberEntity[]> {
    return await this.memberRepository
      .createQueryBuilder('member')
      // 1. Eğitmeni user_id üzerinden bağla (Filtreleme için)
      .innerJoin('member.trainer', 'trainer')

      // 2. Üyenin üyeliklerini getir (Data için)
      // Eğer sadece aktif üyelikleri istiyorsan ikinci parametreye condition ekleyebiliriz
      .leftJoinAndSelect('member.memberships', 'membership')

      // 3. Üyeliğin bağlı olduğu paket ismini de görmek istersen:
      .leftJoinAndSelect('membership.package', 'package')

      // 4. Filtreleme: Sadece login olan eğitmene ait üyeler
      .where('trainer.userId = :userId', { userId })

      // İsteğe bağlı: Sadece "active" olan üyelikleri getirmek istersen:
      // .andWhere('membership.status = :status', { status: 'active' })

      .select([
        'member.id',
        'member.firstName',
        'member.lastName',
        'member.phoneNumber',
        'member.isInside',
        'member.physicalData',
        'member.dateOfBirth',
        'member.gender',
        // Üyelik bilgileri
        'membership.startAt',
        'membership.endAt',
        'membership.usedEntries',
        // Paket bilgileri
        'package.packageName', // Paket adı vs.
      ])
      .orderBy('member.firstName', 'ASC')
      .getMany();
  }

  async getMemberByTrainerUserId(memberId: string) {
    return await this.memberRepository.findOne({
      where: { id: Number(memberId) },
      relations: ['trainer'],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        isInside: true,
        physicalData: true,
        dateOfBirth: true,
        gender: true,
        trainer: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    });
  }

  async getTrainer(userId: string): Promise<TrainerEntity> {
    const trainer = await this.trainerRepository.findOne({
      where: { userId: userId },
      relations: ['tenant'], // Tenant tablosunu sorguya dahil et
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        profilePhotoUrl: true,
        tenant: {
          name: true, // Salonun adını buradan alacağız
        },
      },
    });

    if (!trainer) {
      throw new NotFoundException('Eğitmen bulunamadı.');
    }

    return trainer;
  }
}
