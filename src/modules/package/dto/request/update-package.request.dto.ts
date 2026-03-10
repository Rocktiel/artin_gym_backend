// src/modules/package/dto/update-package.dto.ts
import { PartialType } from '@nestjs/swagger';
import { CreatePackageDto } from './create-package.request.dto';

export class UpdatePackageDto extends PartialType(CreatePackageDto) {}
