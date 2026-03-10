// src/modules/package/package.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PackageEntity } from 'src/common/typeorm';

import { PackageStatus } from 'src/common/enums/Package.enum';
import { CreatePackageDto } from './dto/request/create-package.request.dto';
import { UpdatePackageDto } from './dto/request/update-package.request.dto';

@Injectable()
export class PackageService {
  constructor(
    @InjectRepository(PackageEntity)
    private readonly packageRepo: Repository<PackageEntity>,
  ) {}

  async create(tenantId: string, dto: CreatePackageDto) {
    const newPackage = this.packageRepo.create({
      ...dto,
      tenantId,
    });
    return await this.packageRepo.save(newPackage);
  }

  async update(id: number, tenantId: string, dto: UpdatePackageDto) {
    // Önce paketin o tenant'a ait olup olmadığını kontrol et
    const pkg = await this.packageRepo.preload({
      id,
      tenantId,
      ...dto,
    });

    if (!pkg) {
      throw new NotFoundException(`Güncellenmek istenen paket bulunamadı.`);
    }

    return await this.packageRepo.save(pkg);
  }

  async findAll(tenantId: string) {
    return await this.packageRepo.find({
      where: { tenantId, status: PackageStatus.ACTIVE },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number, tenantId: string) {
    const pkg = await this.packageRepo.findOne({
      where: { id, tenantId },
    });
    if (!pkg) throw new NotFoundException('Paket bulunamadı');
    return pkg;
  }

  async remove(id: number, tenantId: string) {
    const pkg = await this.findOne(id, tenantId);
    // Tamamen silmek yerine status'ü DELETED veya PASSIVE yapman önerilir
    pkg.status = PackageStatus.INACTIVE;
    return await this.packageRepo.save(pkg);
  }
}
