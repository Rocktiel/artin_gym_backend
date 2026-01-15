import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength, MaxLength, IsNotEmpty } from 'class-validator';

export class RegisterTrainerRequestDto {
  // FIRST NAME
  @ApiProperty({ example: 'Ayşe', description: 'Üyenin Adı' })
  @IsString({ message: 'Ad alanı string olmalıdır.' })
  @MinLength(2, { message: 'Ad en az 2 karakter olmalıdır.' })
  @MaxLength(100, { message: 'Ad en fazla 100 karakter olmalıdır.' })
  @IsNotEmpty({ message: 'Ad alanı zorunludur.' })
  firstName: string;

  // LAST NAME
  @ApiProperty({ example: 'Yılmaz', description: 'Üyenin Soyadı' })
  @IsString({ message: 'Soyad alanı string olmalıdır.' })
  @MinLength(2, { message: 'Soyad en az 2 karakter olmalıdır.' })
  @MaxLength(100, { message: 'Soyad en fazla 100 karakter olmalıdır.' })
  @IsNotEmpty({ message: 'Soyad alanı zorunludur.' })
  lastName: string;

  // PHONE NUMBER
  @ApiProperty({
    example: '5321234567',
    description: 'Üyenin telefon numarası (Başında ülke kodu olmadan 10 hane)',
  })
  @IsString({ message: 'Telefon numarası string olmalıdır.' })
  @MinLength(10, { message: 'Telefon numarası en az 10 karakter olmalıdır.' })
  @MaxLength(20, {
    message: 'Telefon numarası en fazla 20 karakter olmalıdır.',
  })
  @IsNotEmpty({ message: 'Telefon numarası zorunludur.' })
  phoneNumber: string;
}
