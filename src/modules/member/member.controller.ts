import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { MemberService } from './member.service';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { Roles } from 'src/common/decorators/roles.decorator';
import { BaseResponse } from 'src/base/response/base.response';
import { UpdatePhysicalDataDto } from './dto/request/update-physical-data.request.dto';
import { UpdateProfilePhotoRequestDto } from './dto/request/update-profile-photo.request.dto';
import { ResponseMessages } from 'src/common/enums/ResponseMessages.enum';

@Controller('member')
export class MemberController {
  constructor(private readonly memberService: MemberService) { }

  @Get('list')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  async getAllMembers(
    @GetUser('tenant_id') tenantId: string,
    @Query('search') search: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<BaseResponse<any>> {
    const result = await this.memberService.getAllMembers(tenantId, {
      search,
      page,
      limit,
    });

    return new BaseResponse(result, true, 'Tüm üyeler listelendi.');
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@Req() req: any) {
    const userId = req.user.sub;
    const member = await this.memberService.getMe(userId);
    return new BaseResponse(member, true, 'Üye bilgileri getirildi.');
  }

  // ✅ Mobil ana sayfa: tek response (Salon yoğunluğu + üyelik kalan gün)
  @Get('dashboard')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Mobil ana sayfa için tek response dashboard' })
  async dashboard(
    @GetUser('sub') userId: string,
    @GetUser('tenant_id') tenantId: string,
  ): Promise<BaseResponse<any>> {
    const data = await this.memberService.getHomeStats(userId, tenantId);
    return new BaseResponse(data, true, ResponseMessages.SUCCESS);
  }

  @Get('active')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  async getActiveMembers(@GetUser('tenant_id') tenantId: string) {
    const result = await this.memberService.getActiveMembers(tenantId);
    return new BaseResponse(result, true, 'Aktif üyeler listelendi.');
  }

  @Get(':id/attendance')
  // @UseGuards(JwtAuthGuard)
  async getAttendance(
    @Param('id') memberId: string,
    @Query('month') month?: number,
    @Query('year') year?: number,
  ) {
    const result = await this.memberService.getMemberAttendanceDays(
      memberId,
      month,
      year,
    );
    return new BaseResponse(result, true, 'Üye katılım günleri getirildi.');
  }

  @Patch(':id/physical-data')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.COMPANY_ADMIN, UserTypes.TRAINER)
  async updatePhysicalData(
    @Param('id') memberId: string,
    @GetUser('tenant_id') tenantId: string,
    @Body() dto: UpdatePhysicalDataDto,
  ) {
    const result = await this.memberService.updatePhysicalData(
      memberId,
      tenantId,
      dto,
    );
    return new BaseResponse(
      result,
      true,
      'Fiziksel veriler güncellendi ve geçmişe kaydedildi.',
    );
  }

  @Get(':id/physical-data/history')
  @UseGuards(JwtAuthGuard)
  async getPhysicalHistory(
    @Param('id') memberId: string,
    @GetUser('tenant_id') tenantId: string,
  ) {
    const result = await this.memberService.getPhysicalDataHistory(
      memberId,
      tenantId,
    );
    return new BaseResponse(
      result,
      true,
      'Üye fiziksel gelişim geçmişi getirildi.',
    );
  }

  // ✅ MEMBER FOTO GET
  @Get(':id/photo')
  @UseGuards(JwtAuthGuard)
  async getMemberPhoto(@Param('id') id: string) {
    const photo = await this.memberService.getMemberPhoto(id);
    return new BaseResponse(photo, true, 'Üye fotoğrafı getirildi.');
  }

  // ✅ MEMBER FOTO PATCH (set / unset)
  @Patch(':id/photo')
  @UseGuards(JwtAuthGuard)
  async updateMemberPhoto(
    @Param('id') id: string,
    @Body() dto: UpdateProfilePhotoRequestDto,
  ) {
    const result = await this.memberService.updateMemberPhoto(
      Number(id),
      dto.profilePhotoUrl,
    );
    return new BaseResponse(result, true, 'Üye fotoğrafı güncellendi.');
  }
}
