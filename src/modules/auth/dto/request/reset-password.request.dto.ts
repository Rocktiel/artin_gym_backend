import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';

import {
    getValidationMessage,
    DtoField,
    ValidationMessage,
} from 'src/common/enums/ValidationMessages.enum';

export class ResetPasswordRequestDto {
    @ApiProperty({ description: 'Şifresi sıfırlanacak kullanıcının idsi' })
    @IsNotEmpty({
        message: getValidationMessage(
            DtoField.USERID,
            ValidationMessage.IS_NOT_EMPTY,
        ),
    })
    userId: number;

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
