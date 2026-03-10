// src/modules/package/dto/package.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import {
  PackageDurationType,
  PackageStatus,
} from 'src/common/enums/Package.enum';

export class CreatePackageDto {
  @ApiProperty({ example: '3 Aylık Standart Paket' })
  @IsString()
  @IsNotEmpty()
  packageName: string;

  @ApiPropertyOptional({ example: 'Tüm fitness alanları dahildir.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1500.0 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  @Min(1)
  durationValue: number;

  @ApiProperty({
    enum: PackageDurationType,
    example: PackageDurationType.MONTH,
  })
  @IsEnum(PackageDurationType)
  durationType: PackageDurationType;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  isUnlimitedAccess?: boolean;
}
