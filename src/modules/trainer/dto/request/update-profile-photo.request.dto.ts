import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateTrainerProfilePhotoRequestDto {
    @IsOptional()
    @IsString()
    @MaxLength(5000)
    profilePhotoUrl?: string;
}
