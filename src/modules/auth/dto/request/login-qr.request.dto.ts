import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

import {
    getValidationMessage,
    DtoField,
    ValidationMessage,
} from 'src/common/enums/ValidationMessages.enum';

export class LoginQrRequestDto {
    @ApiProperty({ description: 'QR içindeki token' })
    @IsNotEmpty({
        message: getValidationMessage(
            DtoField.TOKEN,
            ValidationMessage.IS_NOT_EMPTY,
        ),
    })
    token: string;
}
