import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AnnouncementEntity } from 'src/common/typeorm';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';

@Injectable()
export class AnnouncementService {
    constructor(
        @InjectRepository(AnnouncementEntity)
        private repo: Repository<AnnouncementEntity>,
    ) { }

    // tenantId: number  ✅
    async getAll(tenantId: number) {
        return this.repo.find({
            where: { tenantId },
            order: { createdAt: 'DESC' },
        });
    }

    async create(tenantId: number, dto: CreateAnnouncementDto) {
        const ann = this.repo.create({
            ...dto,
            tenantId,
        });

        return await this.repo.save(ann);
    }

    async update(id: string, tenantId: number, dto: UpdateAnnouncementDto) {
        const ann = await this.repo.findOne({
            where: { id: Number(id), tenantId }, // her ikisi de number
        });

        if (!ann) {
            throw new NotFoundException('Duyuru bulunamadı');
        }

        Object.assign(ann, dto);
        return await this.repo.save(ann);
    }

    async delete(id: string, tenantId: number) {
        const ann = await this.repo.findOne({
            where: { id: Number(id), tenantId },
        });

        if (!ann) {
            throw new NotFoundException('Duyuru bulunamadı');
        }

        await this.repo.remove(ann);
        return { message: 'Duyuru silindi' };
    }
}
