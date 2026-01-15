import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntryStatus, EntryType } from 'src/common/enums/Entry.enums';
import {
  EntryEntity,
  MemberEntity,
  PhysicalDataHistoryEntity,
} from 'src/common/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Between } from 'typeorm';
import { UpdatePhysicalDataDto } from './dto/request/update-physical-data.request.dto';
export interface AttendanceDetail {
  date: string;
  dayName: string;
  entryTime: string;
  exitTime: string | null;
  duration: string | null;
  fullDetail: string;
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
  ) { }

  async countTodayEntries(tenantId: string) {
    const now = new Date();

    // Günün başlangıcı
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    // Günün sonu
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);

    return await this.entryRepo.count({
      where: {
        tenantId,
        entryType: EntryType.ENTRY,
        status: EntryStatus.SUCCESS,
        timestampUtc: Between(start, end),
      },
    });
  }

  async getAllMembers(tenantId: string, { search, page, limit }) {
    // Sorguyu MemberEntity üzerinden başlatıyoruz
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
      ])
      // User tablosundan sadece username ve aktiflik durumunu alalım
      .leftJoin('m.user', 'u')
      .addSelect(['u.username', 'u.isActive'])
      // Trainer tablosundan sadece isimleri alalım
      .leftJoin('m.trainer', 't')
      .addSelect(['t.id', 't.firstName', 't.lastName'])
      .where('m.tenantId = :tenantId', { tenantId });

    if (search) {
      // Hem isim/soyisim hem de telefon numarasına göre arama yapabiliriz
      console.log('Search:', search);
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

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async getMe(userId: string) {
    const member = await this.memberRepo.findOne({
      where: { userId: userId }, // MemberEntity içindeki userId kolonu ile eşleştirir
      relations: ['tenant', 'trainer'], // Salon ve Eğitmen bilgilerini de getirir
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phoneNumber: true,
        status: true,
        isInside: true,
        physicalData: true,
        tenant: {
          id: true,
          name: true,
        },
        trainer: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    });

    if (!member) {
      throw new NotFoundException('Üye profili bulunamadı.');
    }

    return member;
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
    // const qb = this.memberRepo.manager
    //   .createQueryBuilder(EntryEntity, 'e')
    //   /* Önce tarihi Türkiye saatine çeviriyoruz,
    //    sonra ::date ile saat kısmını tamamen silip sadece YYYY-MM-DD bırakıyoruz.
    //    En son bunu string'e cast ediyoruz ki Node.js bunu tekrar objeye çevirip bozmasın.
    // */
    //   .select(
    //     "DISTINCT((e.timestampUtc AT TIME ZONE 'Europe/Istanbul')::date)::text",
    //     'day',
    //   )
    //   .where('e.memberId = :memberId', { memberId })
    //   .andWhere('e.entryType = :type', { type: EntryType.ENTRY })
    //   .andWhere('e.status = :status', { status: EntryStatus.SUCCESS });

    // if (month && year) {
    //   // Ay ve Yıl filtresini de yerel saate göre yapalım
    //   qb.andWhere(
    //     "EXTRACT(MONTH FROM e.timestampUtc AT TIME ZONE 'Europe/Istanbul') = :month",
    //     { month },
    //   );
    //   qb.andWhere(
    //     "EXTRACT(YEAR FROM e.timestampUtc AT TIME ZONE 'Europe/Istanbul') = :year",
    //     { year },
    //   );
    // }

    // const result = await qb.orderBy('day', 'DESC').getRawMany();

    // // result artık direkt ["2025-11-17", "2025-11-15", "2025-11-13"] şeklinde gelecek
    // return result.map((r) => r.day);

    // const qb = this.memberRepo.manager
    //   .createQueryBuilder(EntryEntity, 'e')
    //   .select([
    //     // 1. Ham tarih (Sıralama için)
    //     "(e.timestampUtc AT TIME ZONE 'Europe/Istanbul') as local_time",
    //     // 2. Gün (17, 15, 13)
    //     "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'DD') as day",
    //     // 3. Ay (Kasım, Aralık vb. - Veritabanı diline göre gelir)
    //     "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'FMMonth') as month",
    //     // 4. Yıl (2025)
    //     "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'YYYY') as year",
    //     // 5. Haftanın Günü (Pazartesi, Salı vb.)
    //     "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'FMDay') as day_name",
    //     // 6. Saat:Dakika (01:03)
    //     "TO_CHAR(e.timestampUtc AT TIME ZONE 'Europe/Istanbul', 'HH24:MI') as time",
    //   ])
    //   .where('e.memberId = :memberId', { memberId })
    //   .andWhere('e.entryType = :type', { type: EntryType.ENTRY })
    //   .andWhere('e.status = :status', { status: EntryStatus.SUCCESS });

    // if (month && year) {
    //   qb.andWhere(
    //     "EXTRACT(MONTH FROM e.timestampUtc AT TIME ZONE 'Europe/Istanbul') = :month",
    //     { month },
    //   );
    //   qb.andWhere(
    //     "EXTRACT(YEAR FROM e.timestampUtc AT TIME ZONE 'Europe/Istanbul') = :year",
    //     { year },
    //   );
    // }

    // // En son girişten eskiye doğru sırala
    // const result = await qb.orderBy('local_time', 'DESC').getRawMany();

    // // Veriyi daha okunaklı bir objeye dönüştürelim
    // return result.map((r) => ({
    //   formattedDate: `${r.day} ${r.month} ${r.year}`, // "17 Kasım 2025"
    //   dayName: r.day_name, // "Pazartesi"
    //   time: r.time, // "01:03"
    //   fullDetail: `${r.day} ${r.month} ${r.year}, ${r.day_name} saat ${r.time}`,
    // }));

    // 1. Gün ve Ay isimleri için Türkçe sözlükler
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

    // 2. Hem ENTRY hem EXIT kayıtlarını çekiyoruz (Süre hesaplamak için)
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

    // 3. Giriş-Çıkış eşleştirme ve Türkçe formatlama mantığı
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
          fullDetail: `${entry.day} ${monthsTr[entry.month]} ${entry.year}, ${daysTr[entry.day_name]} - Giriş: ${entry.time}`,
        });
      } else if (entry.type === EntryType.EXIT && lastEntryTime) {
        const exitTime = new Date(entry.local_time);
        const diffMs = exitTime.getTime() - lastEntryTime.getTime();
        const diffMins = Math.round(diffMs / 60000);

        // Son eklenen giriş kaydını güncelle
        const lastResult = results[results.length - 1];
        if (lastResult) {
          lastResult.exitTime = entry.time;
          lastResult.duration = `${diffMins} dk`;
          lastResult.fullDetail += ` | Çıkış: ${entry.time} (${diffMins} dk)`;
        }
        lastEntryTime = null;
      }
    });

    return results.reverse(); // En güncel tarih en üstte
  }

  async updatePhysicalData(
    memberId: string,
    tenantId: string,
    newData: UpdatePhysicalDataDto,
  ) {
    return await this.dataSource.transaction(async (manager) => {
      // 1. Üyenin ana tablodaki verisini güncelle (En son hali için)
      await manager.update(MemberEntity, memberId, {
        physicalData: newData,
      });

      // 2. Geçmiş tablosuna yeni bir kayıt ekle (Geriye dönük takip için)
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
      order: { createdAt: 'DESC' }, // En yeni ölçüm en üstte
    });
  }
}
