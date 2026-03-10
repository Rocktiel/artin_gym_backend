import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntryStatus, EntryType } from 'src/common/enums/Entry.enums';
import {
  EntryEntity,
  MemberEntity,
  PhysicalDataHistoryEntity,
} from 'src/common/typeorm';
import { DataSource, Repository } from 'typeorm';
import { UpdatePhysicalDataDto } from './dto/request/update-physical-data.request.dto';

export interface AttendanceDetail {
  date: string;
  dayName: string;
  entryTime: string;
  exitTime: string | null;
  duration: string | null;
  fullDetail: string;
}

function calculateRemainingDays(endAt: Date): number {
  const now = new Date();
  const end = new Date(endAt);

  const diffMs = end.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return diffDays < 0 ? 0 : diffDays;
}

@Injectable()
export class MemberService {
  constructor(
    @InjectRepository(MemberEntity)
    private readonly memberRepo: Repository<MemberEntity>,
    @InjectRepository(EntryEntity)
    private readonly entryRepo: Repository<EntryEntity>,
    @InjectRepository(PhysicalDataHistoryEntity)
    private readonly historyRepo: Repository<PhysicalDataHistoryEntity>,
    private dataSource: DataSource,
  ) {}

  async getAllMembers(tenantId: string, { search, page, limit }) {
    const qb = this.memberRepo
      .createQueryBuilder('m')
      .select([
        'm.id',
        'm.firstName',
        'm.lastName',
        'm.phoneNumber',
        'm.status',
        'm.isInside',
        'm.createdAt',
        'm.profilePhotoUrl',
      ])
      .leftJoin('m.user', 'u')
      .addSelect(['u.username', 'u.isActive'])
      .leftJoin('m.trainer', 't')
      .addSelect(['t.id', 't.firstName', 't.lastName'])
      .where('m.tenantId = :tenantId', { tenantId });

    if (search) {
      qb.andWhere(
        '(m.firstName ILIKE :search OR m.lastName ILIKE :search OR m.phoneNumber ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    const [data, total] = await qb
      .orderBy('m.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return { data, total, page, limit };
  }

  async getMe(userId: string) {
    const member = await this.memberRepo.findOne({
      where: { userId },
      relations: ['tenant', 'trainer', 'memberships', 'memberships.package'],
      select: {
        id: true,
        firstName: true,
        emergencyContact: true,
        profilePhotoUrl: true,
        gender: true,
        lastName: true,
        phoneNumber: true,
        status: true,
        isInside: true,
        physicalData: true,
        memberships: {
          id: true,
          startAt: true,
          endAt: true,
          package: {
            id: true,
            packageName: true,
          },
        },
        tenant: { id: true, name: true },
        trainer: { id: true, firstName: true, lastName: true },
      },
    });

    const membershipsWithRemaining = member?.memberships?.map((m) => ({
      ...m,
      remainingDays: calculateRemainingDays(m.endAt),
    }));

    return {
      ...member,
      memberships: membershipsWithRemaining ?? [],
    };
  }

  /**
   * ✅ MOBİL ANASAYFA (tek response)
   * - insideCount: salondaki aktif içerideki üye sayısı
   * - membershipRemainingDays: bu member'ın aktif üyeliğinin kalan günü
   */
  async getHomeStats(userId: string, tenantId: string) {
    // 1) salon yoğunluğu
    const insideCount = await this.memberRepo.count({
      where: { tenantId, isInside: true, status: 'active' },
    });

    // 2) member + memberships
    const me = await this.memberRepo.findOne({
      where: { userId, tenantId },
      relations: ['memberships'],
      select: {
        id: true,
        memberships: {
          id: true,
          endAt: true,
          status: true,
        } as any,
      } as any,
    });

    let membershipRemainingDays = 0;

    if (me?.memberships?.length) {
      const now = new Date();

      // aktif sayılabilecekler: endAt gelecekte olanlar
      const valid = me.memberships
        .filter((m: any) => m?.endAt && new Date(m.endAt) > now)
        .sort(
          (a: any, b: any) =>
            new Date(a.endAt).getTime() - new Date(b.endAt).getTime(),
        );

      if (valid.length) {
        membershipRemainingDays = calculateRemainingDays(valid[0].endAt);
      }
    }

    return { insideCount, membershipRemainingDays };
  }

  async getActiveMembers(tenantId: string) {
    return await this.memberRepo.find({
      where: { tenantId, status: 'active' },
    });
  }

  async getMemberAttendanceDays(
    memberId: string,
    month?: number,
    year?: number,
  ) {
    const daysTr = {
      Monday: 'Pazartesi',
      Tuesday: 'Salı',
      Wednesday: 'Çarşamba',
      Thursday: 'Perşembe',
      Friday: 'Cuma',
      Saturday: 'Cumartesi',
      Sunday: 'Pazar',
    };

    const monthsTr = {
      January: 'Ocak',
      February: 'Şubat',
      March: 'Mart',
      April: 'Nisan',
      May: 'Mayıs',
      June: 'Haziran',
      July: 'Temmuz',
      August: 'Ağustos',
      September: 'Eylül',
      October: 'Ekim',
      November: 'Kasım',
      December: 'Aralık',
    };

    const qb = this.memberRepo.manager
      .createQueryBuilder(EntryEntity, 'e')
      .select([
        'e.entryType as type',
        "(e.timestampUtc AT TIME ZONE 'Europe/Istanbul') as local_time",
        "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'DD') as day",
        "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'FMMonth') as month",
        "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'YYYY') as year",
        "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'FMDay') as day_name",
        "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'HH24:MI') as time",
      ])
      .where('e.memberId = :memberId', { memberId })
      .andWhere('e.status = :status', { status: EntryStatus.SUCCESS });

    if (month && year) {
      qb.andWhere(
        "EXTRACT(MONTH FROM e.timestampUtc AT TIME ZONE 'Europe/Istanbul') = :month",
        { month },
      );
      qb.andWhere(
        "EXTRACT(YEAR FROM e.timestampUtc AT TIME ZONE 'Europe/Istanbul') = :year",
        { year },
      );
    }

    const entries = await qb.orderBy('local_time', 'ASC').getRawMany();

    const results: AttendanceDetail[] = [];
    let lastEntryTime: Date | null = null;

    entries.forEach((entry) => {
      if (entry.type === EntryType.ENTRY) {
        lastEntryTime = new Date(entry.local_time);

        results.push({
          date: `${entry.day} ${monthsTr[entry.month] || entry.month} ${entry.year}`,
          dayName: daysTr[entry.day_name] || entry.day_name,
          entryTime: entry.time,
          exitTime: null,
          duration: null,
          fullDetail: `${entry.day} ${monthsTr[entry.month]} ${entry.year}, ${
            daysTr[entry.day_name]
          } - Giriş: ${entry.time}`,
        });
      } else if (entry.type === EntryType.EXIT && lastEntryTime) {
        const exitTime = new Date(entry.local_time);
        const diffMs = exitTime.getTime() - lastEntryTime.getTime();
        const diffMins = Math.round(diffMs / 60000);

        const lastResult = results[results.length - 1];
        if (lastResult) {
          lastResult.exitTime = entry.time;
          lastResult.duration = `${diffMins} dk`;
          lastResult.fullDetail += ` | Çıkış: ${entry.time} (${diffMins} dk)`;
        }
        lastEntryTime = null;
      }
    });

    return results.reverse();
  }

  async updatePhysicalData(
    memberId: string,
    tenantId: string,
    newData: UpdatePhysicalDataDto,
  ) {
    return await this.dataSource.transaction(async (manager) => {
      await manager.update(MemberEntity, memberId, {
        physicalData: newData,
      });

      const history = manager.create(PhysicalDataHistoryEntity, {
        memberId,
        tenantId,
        weightKg: newData.weightKg,
        heightCm: newData.heightCm,
        bodyFatPercentage: newData.bodyFatPercentage,
        note: newData.note,
      });

      await manager.save(history);

      return { message: 'Ölçüm başarıyla kaydedildi.' };
    });
  }

  async getPhysicalDataHistory(memberId: string, tenantId: string) {
    return await this.memberRepo.manager.find(PhysicalDataHistoryEntity, {
      where: { memberId, tenantId },
      order: { createdAt: 'DESC' },
    });
  }

  // ✅ member photo GET
  async getMemberPhoto(memberId: string) {
    const id = Number(memberId);
    const member = await this.memberRepo.findOne({
      where: { id },
      select: { id: true, profilePhotoUrl: true },
    });

    if (!member) throw new NotFoundException('Üye bulunamadı');

    return {
      memberId: member.id,
      profilePhotoUrl: member.profilePhotoUrl ?? null,
    };
  }

  // ✅ member photo PATCH (set/unset)
  async updateMemberPhoto(id: number, profilePhotoUrl?: string) {
    const member = await this.memberRepo.findOne({ where: { id } });
    if (!member) throw new NotFoundException('Üye bulunamadı');
    console.log(id);
    console.log(profilePhotoUrl);
    const cleaned = profilePhotoUrl?.trim();
    member.profilePhotoUrl = cleaned && cleaned.length > 0 ? cleaned : null;

    const saved = await this.memberRepo.save(member);

    return {
      memberId: saved.id,
      profilePhotoUrl: saved.profilePhotoUrl ?? null,
    };
  }
}
