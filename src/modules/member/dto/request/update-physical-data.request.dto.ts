import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min, Max } from 'class-validator';

export class UpdatePhysicalDataDto {
  @ApiProperty({ example: 180 })
  @IsNumber()
  @Min(50)
  @Max(250)
  heightCm: number;

  @ApiProperty({ example: 82.5 })
  @IsNumber()
  @Min(30)
  @Max(300)
  weightKg: number;

  @ApiPropertyOptional({ example: 18.5 })
  @IsOptional()
  @IsNumber()
  @Min(2)
  @Max(70)
  bodyFatPercentage?: number;

  @ApiPropertyOptional({ example: 40.2 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(150)
  muscleMassKg?: number;

  @ApiPropertyOptional({ example: 'Sabah aç karnına ölçüm yapıldı.' })
  @IsOptional()
  @IsString()
  note?: string;
}
