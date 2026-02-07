import { Module } from '@nestjs/common';
import { PackageService } from './package.service';
import { PackageController } from './package.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PackageEntity } from 'src/common/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([PackageEntity])],
  providers: [PackageService],
  controllers: [PackageController],
})
export class PackageModule {}
