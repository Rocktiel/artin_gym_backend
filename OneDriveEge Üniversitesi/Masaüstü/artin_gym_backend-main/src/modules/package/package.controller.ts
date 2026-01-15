// src/modules/package/package.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Patch,
} from '@nestjs/common';
import { PackageService } from './package.service';

import { Roles } from 'src/common/decorators/roles.decorator';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { CreatePackageDto } from './dto/request/create-package.request.dto';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';
import { RolesGuard } from 'src/common/guard/roles.guard';
import { UpdatePackageDto } from './dto/request/update-package.request.dto';
import { BaseResponse } from 'src/base/response/base.response';

@Controller('packages')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PackageController {
  constructor(private readonly packageService: PackageService) {}

  @Post()
  @Roles(UserTypes.COMPANY_ADMIN)
  async create(
    @GetUser('tenant_id') tenantId: string,
    @Body() dto: CreatePackageDto,
  ) {
    const result = await this.packageService.create(tenantId, dto);
    return new BaseResponse(result, true, 'Paket başarıyla oluşturuldu.');
  }

  @Get()
  async findAll(@GetUser('tenant_id') tenantId: string) {
    const result = await this.packageService.findAll(tenantId);
    return new BaseResponse(result, true, 'Paketler başarıyla listelendi.');
  }

  @Delete(':id')
  @Roles(UserTypes.COMPANY_ADMIN)
  async remove(
    @Param('id') id: number,
    @GetUser('tenant_id') tenantId: string,
  ) {
    const result = await this.packageService.remove(id, tenantId);
    return new BaseResponse(
      result,
      true,
      'Paket başarıyla silindi (pasife alındı).',
    );
  }

  @Patch(':id')
  @Roles(UserTypes.COMPANY_ADMIN)
  async update(
    @Param('id') id: number,
    @GetUser('tenant_id') tenantId: string,
    @Body() dto: UpdatePackageDto,
  ) {
    const result = await this.packageService.update(id, tenantId, dto);
    return new BaseResponse(result, true, 'Paket başarıyla güncellendi.');
  }
}
