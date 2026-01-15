import { IsOptional } from 'class-validator';

export class UpdateAnnouncementDto {
    @IsOptional()
    title?: string;

    @IsOptional()
    audience?: string;

    @IsOptional()
    description?: string;
}
