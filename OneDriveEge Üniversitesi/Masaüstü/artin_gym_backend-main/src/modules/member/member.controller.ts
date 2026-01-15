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
import { MemberService } from './member.service';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { Roles } from 'src/common/decorators/roles.decorator';
import { BaseResponse } from 'src/base/response/base.response';
import { UpdatePhysicalDataDto } from './dto/request/update-physical-data.request.dto';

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
    const members = await this.memberService.getMe(userId);
    return new BaseResponse(members, true, 'Üyeler listelendi.');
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
  @Get('stats')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  async getStats(@GetUser('tenant_id') tenantId: string) {
    const active = await this.memberService.getActiveMembers(tenantId);
    const today = await this.memberService.countTodayEntries(tenantId);

    return new BaseResponse(
      {
        activeMembers: active.length,
        todayEntries: today,
      },
      true,
      'Dashboard stats hazır.'
    );
  }


  @Patch(':id/physical-data')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.COMPANY_ADMIN, UserTypes.TRAINER) // Sadece yetkililer girebilir
  async updatePhysicalData(
    @Param('id') memberId: string,
    @GetUser('tenant_id') tenantId: string,
    @Body() dto: UpdatePhysicalDataDto,
  ) {
    console.log(dto);
    console.log(memberId);
    console.log(tenantId);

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
}
