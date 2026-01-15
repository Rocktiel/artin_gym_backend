import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

import { LoginRequestDto } from './dto/request/login.request.dto';
import { JwtPayload } from 'src/common/payloads/jwt.payload';

import {
  MemberEntity,
  MembershipEntity,
  PackageEntity,
  PhysicalDataHistoryEntity,
  TenantEntity,
  TrainerEntity,
  UserEntity,
} from 'src/common/typeorm';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { RegisterMemberRequestDto } from './dto/request/register-member.request.dto';
import { RegisterRequestDto } from './dto/request/register.request.dto';
import { generateRandomPassword } from 'src/utils/random-password-generator';
import { SmsService } from 'src/modules/sms/sms.service';
import { formatPhoneForSms } from 'src/utils/format-phone-sms';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { RegisterTrainerRequestDto } from './dto/request/register-trainer.request.dto';
import {
  PackageDurationType,
  PackageStatus,
} from 'src/common/enums/Package.enum';
import { calculateMembershipDates } from 'src/utils/calculate-dates';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(TenantEntity)
    private readonly tenants: Repository<TenantEntity>,
    @InjectRepository(MemberEntity)
    private readonly memberRepository: Repository<MemberEntity>,
    @InjectRepository(TrainerEntity)
    private readonly trainerRepository: Repository<TrainerEntity>,
    @InjectRepository(MembershipEntity)
    private readonly membershipRepository: Repository<MembershipEntity>,
    @InjectRepository(PackageEntity)
    private readonly packageRepository: Repository<PackageEntity>,
    @InjectRepository(PhysicalDataHistoryEntity)
    private readonly physicalDataRepository: Repository<PhysicalDataHistoryEntity>,
    private dataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly smsService: SmsService,
  ) {}

  async login(dto: LoginRequestDto) {
    const user = await this.userRepository.findOne({
      where: { username: dto.username },
      relations: ['tenant'],
    });

    if (!user || !user.isActive)
      throw new UnauthorizedException('User not found');

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) throw new UnauthorizedException('User not found');

    const payload: JwtPayload = {
      sub: user.id.toString(),
      role: user.role,
      ...(user.tenant ? { tenant_id: user.tenant.id.toString() } : {}),
    };

    const { accessToken, refreshToken, refreshJti } =
      await this.generateTokens(payload);

    const hash = await bcrypt.hash(refreshToken, 10);

    user.hashedRefreshToken = refreshJti;
    user.lastLoginAt = new Date();

    await this.userRepository.save(user);

    return {
      user: {
        id: user.id,
        role: user.role,
        tenant_id: user.tenantId ?? null,
        is_first_login: user.isFirstLogin,
        access_token: accessToken,
        refreshToken,
      },
    };
  }

  async register(dto: RegisterRequestDto) {
    // Username kontrolü
    const existingUser = await this.userRepository.findOne({
      where: { username: dto.username },
    });
    if (existingUser) {
      throw new BadRequestException('Bu username zaten kullanılmakta.');
    }

    // Tenant kontrolü
    const existingTenant = await this.tenants.findOne({
      where: { name: dto.tenantName },
    });
    if (existingTenant) {
      throw new BadRequestException(
        `“${dto.tenantName}” adında bir işletme zaten mevcut.`,
      );
    }
    const phoneNumber = formatPhoneForSms(dto.phoneNumber);
    // Yeni tenant oluştur
    const tenant = this.tenants.create({
      name: dto.tenantName,
      address: dto.address,
      phoneNumber,
    });
    await this.tenants.save(tenant);

    // Parola hash
    const hash = await bcrypt.hash(phoneNumber, 10);

    // Kullanıcı oluştur
    const user = this.userRepository.create({
      username: dto.username,
      password: hash,
      role: UserTypes.COMPANY_ADMIN,
      tenant,
      phoneNumber,
    });

    // Kaydet
    const savedUser = await this.userRepository.save(user);

    return {
      id: savedUser.id,
      username: savedUser.username,
    };
  }

  // Yeni member kaydı oluşturur
  async registerMember(
    dto: RegisterMemberRequestDto,
    tenantId: string, // Yöneticinin ait olduğu tenant ID'si
  ) {
    // Transaction için
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const phoneNumber = formatPhoneForSms(dto.phoneNumber);

      // TÜM sorguları queryRunner.manager üzerinden yapmalısın ki transaction bütünlüğü korunsun
      const existingUser = await queryRunner.manager.findOne(UserEntity, {
        where: { phoneNumber },
      });
      if (existingUser) {
        throw new BadRequestException('Bu PhoneNumber zaten kullanılmakta.');
      }

      const selectedPackage = await queryRunner.manager.findOne(PackageEntity, {
        where: {
          id: Number(dto.packageId),
          tenantId,
          status: PackageStatus.ACTIVE,
        },
      });
      if (!selectedPackage) throw new BadRequestException('Paket bulunamadı');
      const tempPassword = generateRandomPassword();

      // Parola Hash
      const hash = await bcrypt.hash(tempPassword, 10);

      // Kullanıcı Oluştur (Role: MEMBER)
      const newUser = queryRunner.manager.create(UserEntity, {
        username: dto.phoneNumber,
        password: hash,
        role: UserTypes.MEMBER, //Rol MEMBER olacak
        tenantId: tenantId,
        isActive: true, // Varsayılan olarak aktif
        phoneNumber,
      });
      const savedUser = await queryRunner.manager.save(newUser);

      // TRAINER KONTROLÜ
      if (dto.trainerId) {
        const trainer = await queryRunner.manager.findOne(TrainerEntity, {
          where: {
            id: Number(dto.trainerId),
            tenantId: tenantId, // Antrenör bu salona mı ait?
            status: 'active', // Antrenör aktif mi?
          },
        });

        if (!trainer) {
          throw new BadRequestException(
            'Seçilen antrenör bulunamadı veya bu salonda aktif değil.',
          );
        }
      }

      // 3. Member Kaydı
      const member = queryRunner.manager.create(MemberEntity, {
        tenantId: tenantId,
        userId: savedUser.id.toString(),
        firstName: dto.firstName,
        lastName: dto.lastName,
        phoneNumber,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
        emergencyContact: dto.emergencyContact,
        status: 'active',
        physicalData: dto.physicalData,
        trainerId: dto.trainerId,
      });
      const savedMember = await queryRunner.manager.save(member);

      const physicalDataHistory = queryRunner.manager.create(
        PhysicalDataHistoryEntity,
        {
          memberId: savedMember.id.toString(),
          tenantId: tenantId,
          weightKg: dto.physicalData?.weightKg,
          heightCm: dto.physicalData?.heightCm,
          // bodyFatPercentage: dto.physicalData.bodyFatPercentage,
          // note: dto.physicalData.note,
        },
      );
      await queryRunner.manager.save(physicalDataHistory);

      // 4. Tarih hesaplama ve Membership Kaydı
      const { startAt, endAt } = calculateMembershipDates(
        selectedPackage.durationValue,
        selectedPackage.durationType,
      );

      const membership = queryRunner.manager.create(MembershipEntity, {
        tenantId: tenantId,
        memberId: savedMember.id.toString(),
        packageId: selectedPackage.id.toString(),
        startAt,
        endAt,
        status: 'active',
        usedEntries: 0,
      });
      await queryRunner.manager.save(membership);

      // Şifreyi SMS Gönder

      // await this.smsService.sendSms(
      //   newMember.phoneNumber,
      //   `Hoş geldiniz! Giriş şifreniz: ${tempPassword}`,
      // );

      // HER ŞEY TAMAMSA KAYDET
      await queryRunner.commitTransaction();

      return {
        memberId: savedMember.id,
        userId: savedUser.id,
        tenantId: tenantId,
        username: savedUser.username,
        password: tempPassword, // Sadece denemek için, KALDIRILACAK!
      };
    } catch (err) {
      // BİR HATA OLURSA TÜM KAYITLARI GERİ AL (ROLLBACK)
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      // Bağlantıyı serbest bırak
      await queryRunner.release();
    }

    // const tempPassword = generateRandomPassword();

    // // Parola Hash
    // const hash = await bcrypt.hash(tempPassword, 10);

    // // Kullanıcı Oluştur (Role: MEMBER)
    // const newUser = this.userRepository.create({
    //   username: dto.phoneNumber,
    //   password: hash,
    //   role: UserTypes.MEMBER, //Rol MEMBER olacak
    //   tenantId: tenantId,
    //   isActive: true, // Varsayılan olarak aktif
    //   phoneNumber,
    // });
    // const savedUser = await this.userRepository.save(newUser);

    // // Member Oluştur
    // const newMember = this.memberRepository.create({
    //   tenantId: tenantId,
    //   userId: savedUser.id.toString(),
    //   firstName: dto.firstName,
    //   lastName: dto.lastName,
    //   phoneNumber,
    //   dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : undefined,
    //   emergencyContact: dto.emergencyContact,
    //   status: 'active',
    //   physicalData: dto.physicalData,
    //   trainerId: dto.trainerId,
    // });
    // const savedMember = await this.memberRepository.save(newMember);

    // const selectedPackage = await this.packageRepository.findOne({
    //   where: { id: Number(dto.packageId), tenantId },
    // });

    // if (!selectedPackage) {
    //   throw new BadRequestException('Seçilen paket bulunamadı.');
    // }

    // // 2. Bitiş Tarihini Hesapla

    // const { startAt, endAt } = calculateMembershipDates(
    //   selectedPackage.durationValue,
    //   selectedPackage.durationType,
    // );

    // // 3. Üyeliği (Membership) Oluştur
    // const membership = this.membershipRepository.create({
    //   tenantId: tenantId,
    //   memberId: savedMember.id.toString(),
    //   packageId: selectedPackage.id.toString(),
    //   startAt,
    //   endAt,
    //   status: 'active',
    //   usedEntries: 0,
    // });

    // await this.membershipRepository.save(membership);
    // // Şifreyi SMS Gönder

    // // await this.smsService.sendSms(
    // //   newMember.phoneNumber,
    // //   `Hoş geldiniz! Giriş şifreniz: ${tempPassword}`,
    // // );

    // return {
    //   memberId: newMember.id,
    //   userId: savedUser.id,
    //   tenantId: tenantId,
    //   username: savedUser.username,
    //   password: tempPassword, // Sadece denemek için, KALDIRILACAK!
    // };
  }

  async registerTrainer(dto: RegisterTrainerRequestDto, tenantId: string) {
    const phoneNumber = formatPhoneForSms(dto.phoneNumber);

    // PhoneNumber Kontrolü
    if (
      await this.userRepository.findOne({
        where: { phoneNumber },
      })
    ) {
      throw new BadRequestException('Bu PhoneNumber zaten kullanılmakta.');
    }

    // Parola Hash
    const hash = await bcrypt.hash(phoneNumber, 10);

    // Kullanıcı Oluştur
    const newUser = this.userRepository.create({
      username: phoneNumber,
      password: hash,
      role: UserTypes.TRAINER,
      tenantId: tenantId,
      isActive: true,
      phoneNumber,
    });

    const savedUser = await this.userRepository.save(newUser);

    const newTrainer = this.trainerRepository.create({
      tenantId: tenantId,
      userId: savedUser.id.toString(),
      firstName: dto.firstName,
      lastName: dto.lastName,
      phoneNumber,
      status: 'active',
    });
    await this.trainerRepository.save(newTrainer);

    return {
      trainerId: newTrainer.id,
      userId: savedUser.id,
      tenantId: tenantId,
      username: savedUser.username,
      password: hash, // Sadece denemek için, KALDIRILACAK!
    };
  }

  async changePassword(userId: number, newPassword: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    const hash = await bcrypt.hash(newPassword, 10);
    user.password = hash;
    user.isFirstLogin = false;
    await this.userRepository.save(user);
  }

  // JWT access ve refresh token'ları oluşturur.
  private async generateTokens(payload: JwtPayload) {
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: this.configService.get('jwt_service.accessTokenExpiresIn'),
    });
    const refreshJti = randomUUID();
    const refreshToken = await this.jwtService.signAsync(
      {
        ...payload,
        jti: refreshJti,
      },
      {
        expiresIn: this.configService.get('jwt_service.refreshTokenExpiresIn'),
      },
    );
    return { accessToken, refreshToken, refreshJti };
  }

  async logout(userId: number) {
    await this.userRepository.update(userId, {
      hashedRefreshToken: null,
    });
  }

  async refresh(refreshToken: string) {
    let payload: JwtPayload & { jti: string };

    try {
      payload = await this.jwtService.verifyAsync(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.userRepository.findOne({
      where: { id: Number(payload.sub) },
    });

    if (!user || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Access denied');
    }

    if (payload.jti !== user.hashedRefreshToken) {
      user.hashedRefreshToken = null;
      await this.userRepository.save(user);
      throw new UnauthorizedException('Refresh token reused');
    }

    const cleanPayload: JwtPayload = {
      sub: payload.sub,
      role: payload.role,
      ...(payload.tenant_id && { tenant_id: payload.tenant_id }),
    };

    const {
      accessToken,
      refreshToken: newRefreshToken,
      refreshJti,
    } = await this.generateTokens(cleanPayload);

    user.hashedRefreshToken = refreshJti;
    await this.userRepository.save(user);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }
}
