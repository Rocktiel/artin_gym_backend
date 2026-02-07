import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, MaxLength, MinLength } from 'class-validator';
import {
    DtoField,
    ValidationMessage,
    getValidationMessage,
} from 'src/common/enums/ValidationMessages.enum';

export class ForgotPasswordSendCodeRequestDto {
    @ApiProperty()
    @IsNotEmpty({
        message: getValidationMessage(DtoField.PHONE, ValidationMessage.IS_NOT_EMPTY),
    })
    @MinLength(10, {
        message: getValidationMessage(DtoField.PHONE, ValidationMessage.MIN_LENGTH, { value: 10 }),
    })
    @MaxLength(20, {
        message: getValidationMessage(DtoField.PHONE, ValidationMessage.MAX_LENGTH, { value: 20 }),
    })
    phone: string; // SMS modülün "phone" bekliyor
}
