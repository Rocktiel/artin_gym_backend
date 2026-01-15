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
import { ChangePasswordRequestDto } from './dto/request/change-password.request.dto';
import { JwtPayload } from 'src/common/payloads/jwt.payload';
import { RegisterTrainerRequestDto } from './dto/request/register-trainer.request.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Kullanıcı giriş işlemi

  @Throttle({ default: { limit: 4, ttl: 30000 } }) // 30 saniyede 4 kez giriş deneme sınırı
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
      console.log('Login error:', error);
      if (error.getStatus) {
        throw error;
      }
      // Diğer beklenmedik hatalar için genel UnauthorizedException
      throw new UnauthorizedException(ResponseMessages.LOGIN_FAILED);
    }
  }

  @Post('register')
  // @UseGuards(JwtAuthGuard, RolesGuard) // Önce kimlik doğrula, sonra rolü kontrol et
  // @Roles(UserTypes.SUPER_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Yeni tenant oluşturur' })
  @ApiResponse({
    status: 201,
    description: 'Kayıt başarılı',
    type: BaseResponse,
  })
  @ApiResponse({
    status: 400,
    description: 'Geçersiz istek veya USERNAME kullanılmış',
    type: BaseErrorResponse,
  })
  async register(@Body() dto: RegisterRequestDto): Promise<BaseResponse<any>> {
    try {
      const result = await this.authService.register(dto);

      return new BaseResponse(result, true, ResponseMessages.REGISTER_SUCCESS);
    } catch (error) {
      if (error.getStatus) {
        throw error;
      }
      // Diğer beklenmedik hatalar için genel UnauthorizedException
      throw new UnauthorizedException(ResponseMessages.REGISTER_FAILED);
    }
  }

  @Post('register-member')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard) // Önce kimlik doğrula, sonra rolü kontrol et
  @Roles(UserTypes.COMPANY_ADMIN) // Sadece COMPANY_ADMIN çağırabilir
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Mevcut bir işletmeye yeni üye kaydeder' })
  async registerMember(
    @Body() dto: RegisterMemberRequestDto,
    @GetUser('tenant_id') tenantId: string, // Token'dan tenant ID'yi al
  ): Promise<BaseResponse<any>> {
    try {
      // KONTROL: Eğer tenantId yoksa (SUPER_ADMIN gibi), yetki hatası fırlat
      if (!tenantId) {
        throw new ForbiddenException(
          ResponseMessages.FORBIDDEN_NO_TENANT_ACCESS,
        );
      }
      const result = await this.authService.registerMember(dto, tenantId);
      return new BaseResponse(result, true, 'Üye başarıyla kaydedildi.');
    } catch (error) {
      if (error.getStatus) {
        throw error;
      }
      throw new BadRequestException('Üye kaydı başarısız oldu.');
    }
  }

  @Post('register-trainer')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard, RolesGuard) // Önce kimlik doğrula, sonra rolü kontrol et
  @Roles(UserTypes.COMPANY_ADMIN) // Sadece COMPANY_ADMIN çağırabilir
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Mevcut bir işletmeye yeni üye kaydeder' })
  async registerTrainer(
    @Body() dto: RegisterTrainerRequestDto,
    @GetUser('tenant_id') tenantId: string,
  ): Promise<BaseResponse<any>> {
    try {
      // KONTROL: Eğer tenantId yoksa (SUPER_ADMIN gibi), yetki hatası fırlat
      if (!tenantId) {
        throw new ForbiddenException(
          ResponseMessages.FORBIDDEN_NO_TENANT_ACCESS,
        );
      }
      const result = await this.authService.registerTrainer(dto, tenantId);
      return new BaseResponse(result, true, 'Üye başarıyla kaydedildi.');
    } catch (error) {
      if (error.getStatus) {
        throw error;
      }
      throw new BadRequestException('Üye kaydı başarısız oldu.');
    }
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Parolayı yeniler.' })
  async changePassword(
    @Req() req: Request,

    @Body() dto: ChangePasswordRequestDto,
  ): Promise<BaseResponse<any>> {
    try {
      const user = (req as any).user as JwtPayload;

      const result = await this.authService.changePassword(
        Number(user.sub),
        dto.newPassword,
      );
      return new BaseResponse(result, true, 'Parola basarıyla degistirildi.');
    } catch (error) {
      if (error.getStatus) {
        throw error;
      }
      throw new BadRequestException('Parola degistirme basarısız oldu.');
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Access token yeniler' })
  async refresh(
    @Body('refreshToken') refreshToken: string,
  ): Promise<BaseResponse<any>> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    const tokens = await this.authService.refresh(refreshToken);

    return new BaseResponse(tokens, true, ResponseMessages.SUCCESS);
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
