import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';
import {
    DtoField,
    ValidationMessage,
    getValidationMessage,
} from 'src/common/enums/ValidationMessages.enum';

export class ForgotPasswordResetRequestDto {
    @ApiProperty()
    @IsNotEmpty({
        message: getValidationMessage(DtoField.RESET_TOKEN, ValidationMessage.IS_NOT_EMPTY),
    })
    resetToken: string;

    @ApiProperty()
    @IsNotEmpty({
        message: getValidationMessage(DtoField.PASSWORD, ValidationMessage.IS_NOT_EMPTY),
    })
    @MinLength(6, {
        message: getValidationMessage(DtoField.PASSWORD, ValidationMessage.MIN_LENGTH, { value: 6 }),
    })
    @MaxLength(50, {
        message: getValidationMessage(DtoField.PASSWORD, ValidationMessage.MAX_LENGTH, { value: 50 }),
    })
    newPassword: string;
}
