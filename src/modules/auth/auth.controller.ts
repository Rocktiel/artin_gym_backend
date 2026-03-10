import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { AuthService } from './auth.service';

import { BaseResponse } from 'src/base/response/base.response';
import { ResponseMessages } from 'src/common/enums/ResponseMessages.enum';
import { LoginRequestDto } from './dto/request/login.request.dto';
import { RegisterRequestDto } from './dto/request/register.request.dto';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseErrorResponse } from 'src/base/response/baseError.response';
import { RegisterMemberRequestDto } from './dto/request/register-member.request.dto';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { Throttle } from '@nestjs/throttler';
import { JwtPayload } from 'src/common/payloads/jwt.payload';
import { RegisterTrainerRequestDto } from './dto/request/register-trainer.request.dto';
import { ForgotPasswordSendCodeRequestDto } from './dto/request/forgot-password-send-code.request.dto';
import { ForgotPasswordVerifyCodeRequestDto } from './dto/request/forgot-password-verify-code.request.dto';
import { ForgotPasswordResetRequestDto } from './dto/request/forgot-password-reset.request.dto';

// ✅ DTO'lar
import { ChangePasswordRequestDto } from './dto/request/change-password.request.dto';
import { LoginQrRequestDto } from './dto/request/login-qr.request.dto';
import { ResetPasswordRequestDto } from './dto/request/reset-password.request.dto';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);
  constructor(private readonly authService: AuthService) {}

  @Throttle({ default: { limit: 4, ttl: 30000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kullanıcı girişi yapar' })
  @ApiResponse({
    status: 200,
    description: 'Giriş başarılı',
    type: BaseResponse,
  })
  @ApiResponse({
    status: 401,
    description: 'Geçersiz kimlik bilgileri',
    type: BaseErrorResponse,
  })
  async login(@Body() loginDto: LoginRequestDto): Promise<BaseResponse<any>> {
    try {
      const result = await this.authService.login(loginDto);
      return new BaseResponse(result, true, ResponseMessages.LOGIN_SUCCESS);
    } catch (error) {
      if (error.getStatus) throw error;
      throw new UnauthorizedException(ResponseMessages.LOGIN_FAILED);
    }
  }

  // ✅ QR ile login
  @Post('qr-login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'QR token ile giriş yapar' })
  async qrLogin(@Body() dto: LoginQrRequestDto): Promise<BaseResponse<any>> {
    try {
      const result = await this.authService.qrLogin(dto);
      return new BaseResponse(result, true, ResponseMessages.LOGIN_SUCCESS);
    } catch (error) {
      if (error.getStatus) throw error;
      throw new UnauthorizedException('QR ile giriş başarısız');
    }
  }

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Yeni tenant oluşturur' })
  async register(@Body() dto: RegisterRequestDto): Promise<BaseResponse<any>> {
    try {
      const result = await this.authService.register(dto);
      return new BaseResponse(result, true, ResponseMessages.REGISTER_SUCCESS);
    } catch (error) {
      if (error.getStatus) throw error;
      throw new UnauthorizedException(ResponseMessages.REGISTER_FAILED);
    }
  }

  @Post('register-member')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Mevcut bir işletmeye yeni üye kaydeder' })
  async registerMember(
    @Body() dto: RegisterMemberRequestDto,
    @GetUser('tenant_id') tenantId: string,
  ): Promise<BaseResponse<any>> {
    try {
      if (!tenantId) {
        throw new ForbiddenException(
          ResponseMessages.FORBIDDEN_NO_TENANT_ACCESS,
        );
      }
      const result = await this.authService.registerMember(dto, tenantId);
      return new BaseResponse(result, true, 'Üye başarıyla kaydedildi.');
    } catch (error) {
      this.logger.error(error?.message, error?.stack);

      if (error?.getStatus) throw error;

      throw new BadRequestException(
        error?.detail || error?.message || 'Üye kaydı başarısız oldu.',
      );
    }
  }

  @Post('register-trainer')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Mevcut bir işletmeye yeni antrenör kaydeder' })
  async registerTrainer(
    @Body() dto: RegisterTrainerRequestDto,
    @GetUser('tenant_id') tenantId: string,
  ): Promise<BaseResponse<any>> {
    try {
      if (!tenantId) {
        throw new ForbiddenException(
          ResponseMessages.FORBIDDEN_NO_TENANT_ACCESS,
        );
      }
      const result = await this.authService.registerTrainer(dto, tenantId);
      return new BaseResponse(result, true, 'Antrenör başarıyla kaydedildi.');
    } catch (error) {
      this.logger.error(error?.message, error?.stack);

      if (error?.getStatus) throw error;

      throw new BadRequestException(
        error?.detail || error?.message || 'Antrenör kaydı başarısız oldu.',
      );
    }
  }
  // ✅ QR Token Üret (Member kendi token'ını üretir)
  @Post('qr-token')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Member için kısa süreli QR token üretir' })
  async createQrToken(@Req() req: any): Promise<BaseResponse<any>> {
    try {
      const userId = Number(req.user.sub);
      const tenantId = req.user.tenant_id?.toString();

      const result = await this.authService.createQrTokenForMember(
        userId,
        tenantId,
      );
      return new BaseResponse(result, true, 'QR token üretildi.');
    } catch (error) {
      if (error.getStatus) throw error;
      throw new BadRequestException('QR token üretilemedi.');
    }
  }

  // ✅ Kullanıcı kendi şifresini değiştirir (JWT ile güvenli)
  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Kullanıcı kendi parolasını değiştirir' })
  async changePassword(
    @Req() req: any,
    @Body() dto: ChangePasswordRequestDto,
  ): Promise<BaseResponse<any>> {
    try {
      const userId = Number(req.user.sub);

      // dto: { currentPassword, newPassword }
      const result = await this.authService.changeMyPassword(userId, {
        currentPassword: dto.currentPassword,
        newPassword: dto.newPassword,
      });

      return new BaseResponse(result, true, 'Parola başarıyla değiştirildi.');
    } catch (error) {
      if (error.getStatus) throw error;
      throw new BadRequestException('Parola değiştirme başarısız oldu.');
    }
  }

  // ✅ Opsiyonel: Admin reset
  @Post('reset-password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserTypes.COMPANY_ADMIN, UserTypes.SUPER_ADMIN)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin kullanıcı parolasını sıfırlar' })
  async resetPassword(
    @Req() req: any,
    @Body() dto: ResetPasswordRequestDto,
  ): Promise<BaseResponse<any>> {
    try {
      const admin = req.user as JwtPayload;
      const result = await this.authService.resetPasswordAsAdmin(admin, dto);
      return new BaseResponse(result, true, 'Parola sıfırlandı.');
    } catch (error) {
      if (error.getStatus) throw error;
      throw new BadRequestException('Parola sıfırlama başarısız.');
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Access token yeniler' })
  async refresh(
    @Body('refreshToken') refreshToken: string,
  ): Promise<BaseResponse<any>> {
    if (!refreshToken) throw new UnauthorizedException('Refresh token missing');

    const tokens = await this.authService.refresh(refreshToken);
    return new BaseResponse(tokens, true, ResponseMessages.SUCCESS);
  }
  @Post('forgot-password/send-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Şifremi unuttum - OTP gönderir' })
  async forgotPasswordSendCode(
    @Body() dto: ForgotPasswordSendCodeRequestDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.authService.forgotPasswordSendCode(dto.phone);
    return new BaseResponse(result, true, ResponseMessages.SUCCESS_OTP_SENT);
  }

  @Post('forgot-password/verify-code')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Şifremi unuttum - OTP doğrular ve resetToken üretir',
  })
  async forgotPasswordVerifyCode(
    @Body() dto: ForgotPasswordVerifyCodeRequestDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.authService.forgotPasswordVerifyCode(
      dto.phone,
      dto.code,
    );
    return new BaseResponse(
      result,
      true,
      ResponseMessages.SUCCESS_OTP_VERIFIED,
    );
  }

  @Post('forgot-password/reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Şifremi unuttum - resetToken ile yeni şifre belirler',
  })
  async forgotPasswordReset(
    @Body() dto: ForgotPasswordResetRequestDto,
  ): Promise<BaseResponse<any>> {
    const result = await this.authService.forgotPasswordReset(
      dto.resetToken,
      dto.newPassword,
    );
    return new BaseResponse(result, true, 'PASSWORD_UPDATED');
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  async logout(@GetUser('sub') userId: number): Promise<BaseResponse<any>> {
    await this.authService.logout(userId);
    return new BaseResponse(null, true, ResponseMessages.LOGOUT_SUCCESS);
  }
}
