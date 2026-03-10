import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfilePhotoRequestDto {
    @ApiPropertyOptional({ description: 'Profil foto URL (null/boş gelirse siler)' })
    @IsOptional()
    @IsString()
    @MaxLength(500)
    profilePhotoUrl?: string;
}
