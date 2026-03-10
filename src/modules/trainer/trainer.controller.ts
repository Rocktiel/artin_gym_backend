import {
  Body,
  Controller,
  Get,
  Param,
  Req,
  UseGuards,
  Patch,
} from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { TrainerService } from './trainer.service';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { Roles } from 'src/common/decorators/roles.decorator';
import { BaseResponse } from 'src/base/response/base.response';
import { UpdateTrainerProfilePhotoRequestDto } from './dto/request/update-profile-photo.request.dto';

@Controller('trainer')
export class TrainerController {
  constructor(private readonly trainerService: TrainerService) {}

  @Get('list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  @ApiOperation({ summary: 'İşletmeye ait tüm eğitmenleri listeler' })
  async getTrainers(
    @GetUser('tenant_id') tenantId: string,
  ): Promise<BaseResponse<any>> {
    const trainers = await this.trainerService.findAllByTenant(tenantId);
    return new BaseResponse(trainers, true, 'Eğitmenler listelendi.');
  }

  @Get('active-list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  // @Roles(UserTypes.COMPANY_ADMIN)
  @ApiOperation({ summary: 'Aktif eğitmenleri listeler' })
  async getActiveTrainers(@GetUser('tenant_id') tenantId: string) {
    const trainers = await this.trainerService.getActiveTrainers(tenantId);
    return new BaseResponse(trainers, true, 'Aktif eğitmenler listelendi.');
  }

  @Get('my-member/:memberId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserTypes.TRAINER)
  @ApiOperation({ summary: 'Giriş yapan eğitmene ait üyeleri listeler' })
  async getMyMember(@Param('memberId') memberId: string) {
    const member = await this.trainerService.getMemberByTrainerUserId(memberId);
    return new BaseResponse(member, true, 'Üye listelendi.');
  }
  //admin için trainer fotoğrafı güncelleme ve görme endpointleri
  @Get(':id/photo')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  async getTrainerPhoto(@Param('id') id: string) {
    const data = await this.trainerService.getTrainerPhoto(+id);
    return new BaseResponse(data, true, 'Trainer fotoğrafı getirildi.');
  }

  //  Admin: herhangi bir trainer’ın fotosunu güncelle
  @Patch(':id/photo')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.COMPANY_ADMIN)
  async updateTrainerPhoto(
    @Param('id') id: string,
    @Body() dto: UpdateTrainerProfilePhotoRequestDto,
  ) {
    const data = await this.trainerService.updateTrainerPhoto(
      +id,
      dto.profilePhotoUrl,
    );
    return new BaseResponse(data, true, 'Trainer fotoğrafı güncellendi.');
  }

  // ✅ TRAINER kendi foto GET
  @Get('me/photo')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.TRAINER)
  async getMyPhoto(@Req() req: any) {
    const userId = req.user.sub; // JWT payload
    const me = await this.trainerService.getTrainer(userId); // senin mevcut method
    const data = await this.trainerService.getTrainerPhoto(me.id);
    return new BaseResponse(data, true, 'Trainer fotoğrafı getirildi.');
  }

  // ✅ TRAINER kendi foto PATCH (set/unset)
  @Patch('me/photo')
  @UseGuards(JwtAuthGuard)
  @Roles(UserTypes.TRAINER)
  async updateMyPhoto(
    @Req() req: any,
    @Body() dto: UpdateTrainerProfilePhotoRequestDto,
  ) {
    const userId = req.user.sub;
    const me = await this.trainerService.getTrainer(userId);
    const data = await this.trainerService.updateTrainerPhoto(
      me.id,
      dto.profilePhotoUrl,
    );
    return new BaseResponse(data, true, 'Trainer fotoğrafı güncellendi.');
  }

  @Get('my-members')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserTypes.TRAINER)
  @ApiOperation({ summary: 'Giriş yapan eğitmene ait üyeleri listeler' })
  async getMyMembers(@Req() req: any) {
    // Request içindeki user nesnesinden id'yi alıyoruz
    const userId = req.user.sub;
    console.log('Request User ID:', req);
    const members = await this.trainerService.getMembersByTrainerUserId(userId);
    return new BaseResponse(members, true, 'Üyeler listelendi.');
  }

  @Get('me')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserTypes.TRAINER)
  @ApiOperation({ summary: 'Giriş yapan eğitmenin bilgilerini getirir' })
  async getMyProfile(@Req() req: any) {
    const userId = req.user.sub;
    const trainers = await this.trainerService.getTrainer(userId);
    return new BaseResponse(trainers, true, 'Eğitmen bilgileri getirildi.');
  }
}
