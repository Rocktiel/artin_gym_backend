import { Controller, Post, Param, Body, UnauthorizedException, UseGuards, Req } from '@nestjs/common';
import { QrService } from './qr.service';
import { BaseResponse } from 'src/base/response/base.response';
import { ResponseMessages } from 'src/common/enums/ResponseMessages.enum';
import { VerifyQrRequestDto } from './dto/request/verify-qr.request.dto';
import { SkipThrottle } from '@nestjs/throttler';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';

@Controller('qr')
export class QrController {
  constructor(private readonly qrService: QrService) { }

  // ✅ Member kendi QR tokenını üretir
  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  @Post('generate')
  async generateMyQr(@Req() req: any) {
    try {
      const userId = req.user.sub; // userId string
      const token = await this.qrService.generateQrTokenForUserId(userId);

      return new BaseResponse(
        token,
        true,
        ResponseMessages.SUCCESS_QR_TOKEN_GENERATED,
      );
    } catch (error) {
      return new BaseResponse(
        null,
        false,
        error.message || ResponseMessages.GENERATE_QR_TOKEN_ERROR,
      );
    }
  }

  @Post('verify')
  async verifyQr(@Body() dto: VerifyQrRequestDto) {
    if (!dto.token) throw new UnauthorizedException('QR token missing.');

    try {
      const result = await this.qrService.verifyQrToken(dto.token);
      return new BaseResponse(result, true, ResponseMessages.SUCCESS_VERIFY_QR);
    } catch (error) {
      return new BaseResponse(
        null,
        false,
        error.message || ResponseMessages.VERIFY_QR_TOKEN_ERROR,
      );
    }
  }
}
