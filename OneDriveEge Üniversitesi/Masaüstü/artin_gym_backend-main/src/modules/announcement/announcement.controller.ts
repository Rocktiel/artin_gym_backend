import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';
import { AnnouncementService } from './announcement.service';
import { JwtAuthGuard } from 'src/common/guard/jwt-auth.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { UserTypes } from 'src/common/enums/UserTypes.enums';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';
import { BaseResponse } from 'src/base/response/base.response';

@Controller('announcement')
@UseGuards(JwtAuthGuard)
@Roles(UserTypes.COMPANY_ADMIN)
export class AnnouncementController {
    constructor(private readonly service: AnnouncementService) { }

    @Get()
    async getAll(@GetUser('tenant_id') tenantId: string) {
        const tenantIdNum = Number(tenantId);
        const data = await this.service.getAll(tenantIdNum);
        return new BaseResponse(data, true, 'Duyurular listelendi.');
    }

    @Post()
    async create(
        @GetUser('tenant_id') tenantId: string,
        @Body() dto: CreateAnnouncementDto,
    ) {
        const tenantIdNum = Number(tenantId);
        const data = await this.service.create(tenantIdNum, dto);
        return new BaseResponse(data, true, 'Duyuru oluşturuldu.');
    }

    @Patch(':id')
    async update(
        @Param('id') id: string,
        @GetUser('tenant_id') tenantId: string,
        @Body() dto: UpdateAnnouncementDto,
    ) {
        const tenantIdNum = Number(tenantId);
        const data = await this.service.update(id, tenantIdNum, dto);
        return new BaseResponse(data, true, 'Duyuru güncellendi.');
    }

    @Delete(':id')
    async delete(
        @Param('id') id: string,
        @GetUser('tenant_id') tenantId: string,
    ) {
        const tenantIdNum = Number(tenantId);
        await this.service.delete(id, tenantIdNum);
        return new BaseResponse(null, true, 'Duyuru silindi.');
    }
}
