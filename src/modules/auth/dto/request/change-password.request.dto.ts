import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';

import {
  getValidationMessage,
  DtoField,
  ValidationMessage,
} from 'src/common/enums/ValidationMessages.enum';

export class ChangePasswordRequestDto {
  @ApiProperty({ description: 'Mevcut şifre' })
  @MinLength(6, {
    message: getValidationMessage(
      DtoField.CURRENT_PASSWORD,
      ValidationMessage.MIN_LENGTH,
      { value: 6 },
    ),
  })
  @MaxLength(50, {
    message: getValidationMessage(
      DtoField.CURRENT_PASSWORD,
      ValidationMessage.MAX_LENGTH,
      { value: 50 },
    ),
  })
  @IsNotEmpty({
    message: getValidationMessage(
      DtoField.CURRENT_PASSWORD,
      ValidationMessage.IS_NOT_EMPTY,
    ),
  })
  currentPassword: string;

  @ApiProperty({ description: 'Yeni şifre' })
  @MinLength(6, {
    message: getValidationMessage(
      DtoField.PASSWORD,
      ValidationMessage.MIN_LENGTH,
      { value: 6 },
    ),
  })
  @MaxLength(50, {
    message: getValidationMessage(
      DtoField.PASSWORD,
      ValidationMessage.MAX_LENGTH,
      { value: 50 },
    ),
  })
  @IsNotEmpty({
    message: getValidationMessage(
      DtoField.PASSWORD,
      ValidationMessage.IS_NOT_EMPTY,
    ),
  })
  newPassword: string;
}
