import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';
import {
    DtoField,
    ValidationMessage,
    getValidationMessage,
} from 'src/common/enums/ValidationMessages.enum';

export class ForgotPasswordVerifyCodeRequestDto {
    @ApiProperty()
    @IsNotEmpty({
        message: getValidationMessage(DtoField.PHONE, ValidationMessage.IS_NOT_EMPTY),
    })
    phone: string;

    @ApiProperty()
    @IsNotEmpty({
        message: getValidationMessage(DtoField.CODE, ValidationMessage.IS_NOT_EMPTY),
    })
    @MinLength(4, {
        message: getValidationMessage(DtoField.CODE, ValidationMessage.MIN_LENGTH, { value: 4 }),
    })
    @MaxLength(6, {
        message: getValidationMessage(DtoField.CODE, ValidationMessage.MAX_LENGTH, { value: 6 }),
    })
    code: string;
}
