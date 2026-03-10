import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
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
import { PackageStatus } from 'src/common/enums/Package.enum';
import { calculateMembershipDates } from 'src/utils/calculate-dates';

// ✅ DTO'lar
import { ChangePasswordRequestDto } from './dto/request/change-password.request.dto';
import { LoginQrRequestDto } from './dto/request/login-qr.request.dto';
import { ResetPasswordRequestDto } from './dto/request/reset-password.request.dto';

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

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) throw new UnauthorizedException('User not found');

    const payload: JwtPayload = {
      sub: user.id.toString(),
      role: user.role,
      ...(user.tenant ? { tenant_id: user.tenant.id.toString() } : {}),
    };

    const { accessToken, refreshToken, refreshJti } =
      await this.generateTokens(payload);

    // not: hesaplanıyor ama kullanılmıyor (kırmadan bırakıyorum)
    await bcrypt.hash(refreshToken, 10);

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
  async forgotPasswordSendCode(rawPhone: string) {
    const phoneNumber = formatPhoneForSms(rawPhone);

    // Bu telefona ait kullanıcı var mı?
    const user = await this.userRepository.findOne({
      where: { phoneNumber, isActive: true },
    });
    if (!user) {
      throw new BadRequestException('Bu numaraya ait kullanıcı bulunamadı.');
    }

    // SMS modülün zaten OTP üretiyor + DB’ye kaydediyor
    const result = await this.smsService.sendCode(rawPhone);

    // PROD: result.code dönmesin (sms.service.ts içinde kaldıracaksın)
    return { success: true, result };
  }

  async forgotPasswordVerifyCode(phone: string, code: string) {
    const verify = await this.smsService.verifyCode(phone, code);

    if (!verify.success) {
      throw new UnauthorizedException(verify.message || 'Kod yanlış.');
    }

    const phoneNumber = formatPhoneForSms(phone);

    // kullanıcı var mı (verify’den sonra tekrar kontrol iyi olur)
    const user = await this.userRepository.findOne({
      where: { phoneNumber, isActive: true },
    });
    if (!user) {
      throw new BadRequestException('Bu numaraya ait kullanıcı bulunamadı.');
    }

    // ✅ Reset token üret (5dk)
    const resetSecret =
      this.configService.get<string>('jwt_service.resetSecret') ||
      process.env.JWT_RESET_SECRET;

    const resetToken = await this.jwtService.signAsync(
      {
        sub: user.id.toString(),
        phoneNumber,
        purpose: 'RESET_PASSWORD',
      },
      {
        expiresIn: '5m',
        ...(resetSecret ? { secret: resetSecret } : {}),
      },
    );

    return { resetToken };
  }

  async forgotPasswordReset(resetToken: string, newPassword: string) {
    const resetSecret =
      this.configService.get<string>('jwt_service.resetSecret') ||
      process.env.JWT_RESET_SECRET;

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(resetToken, {
        ...(resetSecret ? { secret: resetSecret } : {}),
      });
    } catch {
      throw new UnauthorizedException(
        'Reset token geçersiz veya süresi dolmuş.',
      );
    }

    if (payload?.purpose !== 'RESET_PASSWORD' || !payload?.sub) {
      throw new UnauthorizedException('Reset token payload hatalı.');
    }

    const userId = Number(payload.sub);

    const user = await this.userRepository.findOne({
      where: { id: userId, isActive: true },
    });
    if (!user) throw new BadRequestException('Kullanıcı bulunamadı.');

    const hash = await bcrypt.hash(newPassword, 10);
    user.password = hash;
    user.isFirstLogin = false;

    // İsteğe bağlı: refresh invalidate
    user.hashedRefreshToken = null;

    await this.userRepository.save(user);

    return { success: true };
  }

  async register(dto: RegisterRequestDto) {
    const existingUser = await this.userRepository.findOne({
      where: { username: dto.username },
    });
    if (existingUser) {
      throw new BadRequestException('Bu username zaten kullanılmakta.');
    }

    const existingTenant = await this.tenants.findOne({
      where: { name: dto.tenantName },
    });
    if (existingTenant) {
      throw new BadRequestException(
        `“${dto.tenantName}” adında bir işletme zaten mevcut.`,
      );
    }

    const phoneNumber = formatPhoneForSms(dto.phoneNumber);

    const tenant = this.tenants.create({
      name: dto.tenantName,
      address: dto.address,
      phoneNumber,
    });
    await this.tenants.save(tenant);

    const hash = await bcrypt.hash(phoneNumber, 10);

    const user = this.userRepository.create({
      username: dto.username,
      password: hash,
      role: UserTypes.COMPANY_ADMIN,
      tenant,
      phoneNumber,
    });

    const savedUser = await this.userRepository.save(user);

    return {
      id: savedUser.id,
      username: savedUser.username,
    };
  }

  async registerMember(dto: RegisterMemberRequestDto, tenantId: string) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const phoneNumber = formatPhoneForSms(dto.phoneNumber);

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
      const hash = await bcrypt.hash(tempPassword, 10);

      const newUser = queryRunner.manager.create(UserEntity, {
        username: dto.phoneNumber,
        password: hash,
        role: UserTypes.MEMBER,
        tenantId,
        isActive: true,
        phoneNumber,
      });
      const savedUser = await queryRunner.manager.save(newUser);

      if (dto.trainerId) {
        const trainer = await queryRunner.manager.findOne(TrainerEntity, {
          where: {
            id: Number(dto.trainerId),
            tenantId,
            status: 'active',
          },
        });

        if (!trainer) {
          throw new BadRequestException(
            'Seçilen antrenör bulunamadı veya bu salonda aktif değil.',
          );
        }
      }

      const member = queryRunner.manager.create(MemberEntity, {
        tenantId,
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
          tenantId,
          weightKg: dto.physicalData?.weightKg,
          heightCm: dto.physicalData?.heightCm,
        },
      );
      await queryRunner.manager.save(physicalDataHistory);

      const { startAt, endAt } = calculateMembershipDates(
        selectedPackage.durationValue,
        selectedPackage.durationType,
      );

      const membership = queryRunner.manager.create(MembershipEntity, {
        tenantId,
        memberId: savedMember.id.toString(),
        packageId: selectedPackage.id.toString(),
        startAt,
        endAt,
        status: 'active',
        usedEntries: 0,
      });
      await queryRunner.manager.save(membership);

      await queryRunner.commitTransaction();

      return {
        memberId: savedMember.id,
        userId: savedUser.id,
        tenantId,
        username: savedUser.username,
        password: tempPassword, // prod’da kaldır
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async registerTrainer(dto: RegisterTrainerRequestDto, tenantId: string) {
    const phoneNumber = formatPhoneForSms(dto.phoneNumber);

    const exists = await this.userRepository.findOne({
      where: { phoneNumber },
    });
    if (exists)
      throw new BadRequestException('Bu PhoneNumber zaten kullanılmakta.');

    const hash = await bcrypt.hash(phoneNumber, 10);

    const newUser = this.userRepository.create({
      username: phoneNumber,
      password: hash,
      role: UserTypes.TRAINER,
      tenantId,
      isActive: true,
      phoneNumber,
    });

    const savedUser = await this.userRepository.save(newUser);

    const newTrainer = this.trainerRepository.create({
      tenantId,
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
      tenantId,
      username: savedUser.username,
      password: hash, // prod’da kaldır
    };
  }

  // (istersen admin reset vs başka yerlerde kullanılır)
  async changePassword(userId: number, newPassword: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const hash = await bcrypt.hash(newPassword, 10);
    user.password = hash;
    user.isFirstLogin = false;
    await this.userRepository.save(user);

    return { message: 'Parola değiştirildi' };
  }

  // ✅ Kullanıcı kendi şifresini değiştirir (JWT ile güvenli)
  async changeMyPassword(userId: number, dto: ChangePasswordRequestDto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const ok = await bcrypt.compare(dto.currentPassword, user.password);
    if (!ok) throw new UnauthorizedException('Mevcut şifre yanlış');

    const hash = await bcrypt.hash(dto.newPassword, 10);
    user.password = hash;
    user.isFirstLogin = false;

    await this.userRepository.save(user);

    return { message: 'Parola başarıyla değiştirildi' };
  }

  // ✅ Admin reset
  async resetPasswordAsAdmin(admin: JwtPayload, dto: ResetPasswordRequestDto) {
    if (
      admin.role !== UserTypes.COMPANY_ADMIN &&
      admin.role !== UserTypes.SUPER_ADMIN
    ) {
      throw new ForbiddenException('Yetkin yok');
    }

    const user = await this.userRepository.findOne({
      where: { id: dto.userId },
      relations: ['tenant'],
    });
    if (!user) throw new NotFoundException('User not found');

    if (
      admin.role === UserTypes.COMPANY_ADMIN &&
      admin.tenant_id &&
      user.tenantId?.toString() !== admin.tenant_id.toString()
    ) {
      throw new ForbiddenException('Bu kullanıcıya erişimin yok');
    }

    const hash = await bcrypt.hash(dto.newPassword, 10);
    user.password = hash;
    user.isFirstLogin = false;

    await this.userRepository.save(user);

    return { message: 'Parola admin tarafından sıfırlandı' };
  }

  // ✅ QR ile login
  async qrLogin(dto: LoginQrRequestDto) {
    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(dto.token);
    } catch {
      throw new UnauthorizedException('QR token geçersiz');
    }

    const memberId = payload?.sub?.toString();
    const tenantId = payload?.tenant_id?.toString();

    if (!memberId || !tenantId) {
      throw new UnauthorizedException('QR payload hatalı');
    }

    const member = await this.memberRepository.findOne({
      where: { id: memberId as any, tenantId },
      relations: ['user', 'tenant'],
    });

    if (!member?.user || !member.user.isActive) {
      throw new UnauthorizedException('Üye bulunamadı');
    }

    const cleanPayload: JwtPayload = {
      sub: member.user.id.toString(),
      role: member.user.role,
      ...(tenantId ? { tenant_id: tenantId } : {}),
    };

    const { accessToken, refreshToken, refreshJti } =
      await this.generateTokens(cleanPayload);

    member.user.hashedRefreshToken = refreshJti;
    member.user.lastLoginAt = new Date();
    await this.userRepository.save(member.user);

    return {
      user: {
        id: member.user.id,
        role: member.user.role,
        tenant_id: member.user.tenantId ?? null,
        is_first_login: member.user.isFirstLogin,
        access_token: accessToken,
        refreshToken,
      },
    };
  }
  // ✅ QR Token üret (Member -> kiosk/turnike login)
  async createQrTokenForMember(userId: number, tenantId?: string) {
    if (!tenantId) {
      throw new ForbiddenException('Tenant bilgisi bulunamadı');
    }

    // Bu user'a ait member kaydını bul
    const member = await this.memberRepository.findOne({
      where: {
        userId: userId.toString(),
        tenantId: tenantId,
        status: 'active',
      },
      select: {
        id: true,
        tenantId: true,
        status: true,
      },
    });

    if (!member) {
      throw new NotFoundException('Member bulunamadı');
    }

    // QR token payload: sub = memberId (qrLogin bunu bekliyor)
    const qrPayload = {
      sub: member.id.toString(),
      tenant_id: member.tenantId.toString(),
      purpose: 'qr_login',
    };

    // Kısa süreli token (örn. 2 dakika)
    const expiresIn = '2m';

    const token = await this.jwtService.signAsync(qrPayload, { expiresIn });

    return {
      token,
      expiresIn, // frontend bilsin
    };
  }

  private async generateTokens(payload: JwtPayload) {
    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: this.configService.get('jwt_service.accessTokenExpiresIn'),
    });

    const refreshJti = randomUUID();

    const refreshToken = await this.jwtService.signAsync(
      { ...payload, jti: refreshJti },
      {
        expiresIn: this.configService.get('jwt_service.refreshTokenExpiresIn'),
      },
    );

    return { accessToken, refreshToken, refreshJti };
  }

  async logout(userId: number) {
    await this.userRepository.update(userId, { hashedRefreshToken: null });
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
